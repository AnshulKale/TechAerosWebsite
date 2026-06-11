import asyncHandler from 'express-async-handler';
import crypto from 'crypto';
import axios from 'axios';
import multer from 'multer';
import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { r2 } from '../config/r2.js';
import ObfuscationCredit from '../models/ObfuscationCredit.js';
import ObfuscationJob from '../models/ObfuscationJob.js';
import { obfuscate } from '../utils/obfuscationEngine.js';
import { getPayPalAccessToken } from '../utils/paypalUtils.js';
import { notify } from '../utils/notify.js';

// ─── Constants ────────────────────────────────────────────────────────────────

const R2_BUCKET = process.env.R2_BUCKET_NAME;

// All packages are defined server-side only — never trust client-sent prices.
const PACKAGES = {
  standard_10: { tier1: 10, tier2: 0, price: '2.00', label: 'Obfuscation Pack (10 uses)' },
};

// Multer: accept only .lua / .luau files up to 200 KB, store in memory
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /\.(lua|luau)$/i.test(file.originalname);
    cb(ok ? null : new Error('Only .lua and .luau files are accepted.'), ok);
  },
});

// ─── 1. GetCredits ────────────────────────────────────────────────────────────
// GET /api/obfuscator/credits
// Returns the user's remaining credit counts for each tier.
export const getCredits = asyncHandler(async (req, res) => {
  const doc = await ObfuscationCredit.findOne({ user: req.user._id });
  res.json({ tier1: doc?.tier1 ?? 0, tier2: doc?.tier2 ?? 0 });
});

// ─── 2. GetPackages ───────────────────────────────────────────────────────────
// GET /api/obfuscator/packages
// Returns available packages (for frontend pricing display).
export const getPackages = asyncHandler(async (req, res) => {
  const list = Object.entries(PACKAGES).map(([id, pkg]) => ({ id, ...pkg }));
  res.json(list);
});

// ─── 3. CreatePurchaseOrder ───────────────────────────────────────────────────
// POST /api/obfuscator/purchase/create
// Creates a PayPal order for a credit package. Returns the PayPal order ID
// which the frontend passes to the PayPal Buttons component.
export const createPurchaseOrder = asyncHandler(async (req, res) => {
  const { packageId } = req.body;
  const pkg = PACKAGES[packageId];
  if (!pkg) return res.status(400).json({ message: 'Invalid package.' });

  const accessToken = await getPayPalAccessToken();
  const response = await axios.post(
    `${process.env.PAYPAL_API_BASE}/v2/checkout/orders`,
    {
      intent: 'CAPTURE',
      purchase_units: [{
        amount: { currency_code: 'USD', value: pkg.price },
        description: `TechAeros Obfuscator — ${pkg.label}`,
      }],
    },
    { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } }
  );

  res.json({ paypalOrderId: response.data.id });
});

// ─── 4. CapturePurchase ───────────────────────────────────────────────────────
// POST /api/obfuscator/purchase/capture
// Verifies PayPal capture and atomically adds credits to the user's account.
export const capturePurchase = asyncHandler(async (req, res) => {
  const { paypalOrderId, packageId } = req.body;
  if (!paypalOrderId || !packageId) {
    return res.status(400).json({ message: 'paypalOrderId and packageId are required.' });
  }

  const pkg = PACKAGES[packageId];
  if (!pkg) return res.status(400).json({ message: 'Invalid package.' });

  // Capture the payment on PayPal's side
  let captureData;
  try {
    const accessToken = await getPayPalAccessToken();
    const response = await axios.post(
      `${process.env.PAYPAL_API_BASE}/v2/checkout/orders/${paypalOrderId}/capture`,
      {},
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    captureData = response.data;
  } catch (err) {
    console.error('[OBFUSCATOR] PayPal capture failed:', err.response?.data || err.message);
    return res.status(400).json({ message: 'Payment could not be completed. Please try again.' });
  }

  const capture = captureData?.purchase_units?.[0]?.payments?.captures?.[0];
  if (capture?.status !== 'COMPLETED') {
    return res.status(400).json({ message: 'Payment was not approved.' });
  }

  // Verify amount matches to prevent tampered package IDs
  const capturedAmount = parseFloat(capture?.amount?.value ?? 0);
  const expectedAmount = parseFloat(pkg.price);
  if (Math.abs(capturedAmount - expectedAmount) > 0.01) {
    console.error(`[OBFUSCATOR ALERT] Amount mismatch: expected $${expectedAmount} captured $${capturedAmount} user=${req.user._id}`);
    return res.status(400).json({ message: 'Payment amount mismatch. Please contact support.' });
  }

  // Atomically add credits — upsert so the doc is created on first purchase
  const updated = await ObfuscationCredit.findOneAndUpdate(
    { user: req.user._id },
    { $inc: { tier1: pkg.tier1, tier2: pkg.tier2 } },
    { new: true, upsert: true }
  );

  console.log(`[OBFUSCATOR] User ${req.user._id} purchased package "${packageId}" — credits now: tier1=${updated.tier1} tier2=${updated.tier2}`);

  await notify(
    req.user._id,
    `Obfuscator credits added — you now have ${updated.tier1} Tier 1 and ${updated.tier2} Tier 2 credit${updated.tier1 + updated.tier2 === 1 ? '' : 's'}. 🔐`,
    '/obfuscator'
  );

  res.json({ message: 'Credits added.', tier1: updated.tier1, tier2: updated.tier2 });
});

// ─── 5. RunObfuscation ────────────────────────────────────────────────────────
// POST /api/obfuscator/run  (multipart/form-data: file + tier)
// Atomically deducts 1 credit, obfuscates the uploaded file, stores result to R2,
// creates a job record, and returns a short-lived download URL.
export const runObfuscation = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });

  const tier = req.body.tier;
  if (tier !== 'tier1' && tier !== 'tier2') {
    return res.status(400).json({ message: 'Invalid tier. Must be "tier1" or "tier2".' });
  }

  const tierField = tier; // 'tier1' or 'tier2'

  // Atomically deduct 1 credit — fails if count is already 0 (race-condition safe)
  const creditDoc = await ObfuscationCredit.findOneAndUpdate(
    { user: req.user._id, [tierField]: { $gte: 1 } },
    { $inc: { [tierField]: -1 } },
    { new: true }
  );
  if (!creditDoc) {
    return res.status(402).json({ message: `No ${tier === 'tier1' ? 'Tier 1' : 'Tier 2'} credits remaining.` });
  }

  // Run the obfuscation engine
  let obfuscated;
  try {
    const code = req.file.buffer.toString('utf8');
    obfuscated = obfuscate(code, tier);
  } catch (engineErr) {
    // Refund the credit if the engine fails
    await ObfuscationCredit.findOneAndUpdate(
      { user: req.user._id },
      { $inc: { [tierField]: 1 } }
    );
    console.error('[OBFUSCATOR] Engine error:', engineErr.message);
    return res.status(422).json({ message: `Obfuscation failed: ${engineErr.message}` });
  }

  // Upload obfuscated file to R2
  const jobId = crypto.randomUUID();
  const ext = req.file.originalname.endsWith('.luau') ? '.luau' : '.lua';
  const baseName = req.file.originalname.replace(/\.(lua|luau)$/i, '');
  const r2Key = `obfuscations/${req.user._id}/${jobId}/${baseName}_obfuscated${ext}`;

  try {
    await r2.send(new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: r2Key,
      Body: Buffer.from(obfuscated, 'utf8'),
      ContentType: 'text/plain',
    }));
  } catch (r2Err) {
    // Refund credit if storage fails
    await ObfuscationCredit.findOneAndUpdate(
      { user: req.user._id },
      { $inc: { [tierField]: 1 } }
    );
    console.error('[OBFUSCATOR] R2 upload failed:', r2Err.message);
    return res.status(500).json({ message: 'Failed to store obfuscated file. Your credit has been refunded.' });
  }

  // Create job record
  const fileExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  const job = await ObfuscationJob.create({
    user: req.user._id,
    originalFilename: req.file.originalname,
    tier,
    r2Key,
    fileExpiresAt,
    status: 'completed',
  });

  // Generate presigned download URL (1-hour expiry)
  const downloadUrl = await getSignedUrl(
    r2,
    new GetObjectCommand({
      Bucket: R2_BUCKET,
      Key: r2Key,
      ResponseContentDisposition: `attachment; filename="${baseName}_obfuscated${ext}"`,
    }),
    { expiresIn: 3600 }
  );

  // On-site notification — the job stays re-downloadable from history
  notify(
    req.user._id,
    `Obfuscation complete: "${baseName}${ext}" is ready to download.`,
    '/obfuscator'
  );

  res.json({
    jobId: job._id,
    filename: `${baseName}_obfuscated${ext}`,
    downloadUrl,
    credits: { tier1: creditDoc.tier1, tier2: creditDoc.tier2 },
  });
});

// ─── 6. GetHistory ────────────────────────────────────────────────────────────
// GET /api/obfuscator/history
// Returns the authenticated user's past obfuscation jobs.
export const getHistory = asyncHandler(async (req, res) => {
  const jobs = await ObfuscationJob.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .select('originalFilename tier status fileExpiresAt createdAt r2Key');

  const now = new Date();
  const result = jobs.map(j => ({
    _id: j._id,
    originalFilename: j.originalFilename,
    tier: j.tier,
    status: j.status,
    createdAt: j.createdAt,
    fileExpiresAt: j.fileExpiresAt,
    expired: !j.r2Key || j.fileExpiresAt < now,
  }));

  res.json(result);
});

// ─── 7. GetDownloadUrl ────────────────────────────────────────────────────────
// GET /api/obfuscator/download/:jobId
// Generates a fresh presigned URL for a past job. Validates ownership.
export const getDownloadUrl = asyncHandler(async (req, res) => {
  const job = await ObfuscationJob.findOne({
    _id: req.params.jobId,
    user: req.user._id,   // ownership check — users can only download their own files
  });

  if (!job) return res.status(404).json({ message: 'Job not found.' });
  if (!job.r2Key || job.fileExpiresAt < new Date()) {
    return res.status(410).json({ message: 'This file has expired (30-day limit). Re-run the obfuscation to get a new file.' });
  }

  const ext = job.originalFilename.endsWith('.luau') ? '.luau' : '.lua';
  const baseName = job.originalFilename.replace(/\.(lua|luau)$/i, '');
  const downloadFilename = `${baseName}_obfuscated${ext}`;

  const downloadUrl = await getSignedUrl(
    r2,
    new GetObjectCommand({
      Bucket: R2_BUCKET,
      Key: job.r2Key,
      ResponseContentDisposition: `attachment; filename="${downloadFilename}"`,
    }),
    { expiresIn: 3600 }
  );

  res.json({ downloadUrl, filename: downloadFilename });
});
