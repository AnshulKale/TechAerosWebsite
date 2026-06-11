import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

const app = express();

// Trust the first proxy hop (Render, Railway, Fly, etc.) so that
// express-rate-limit reads the real client IP from X-Forwarded-For,
// not the internal proxy IP (which would make all users share one limit).
app.set('trust proxy', 1);

// Build the allowlist from env + any hardcoded production domains.
// Using a function instead of a static string so we can support multiple
// origins (Vercel preview URLs, custom domain, www variant) without a proxy.
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'https://techaeros.online',
  'https://www.techaeros.online',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server requests that have no Origin header (curl, Postman, webhooks)
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: ${origin} not allowed`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true
}));

import { authMiddleware } from './middleware/authMiddleware.js';


import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import attributeFieldRoutes from './routes/attributeFieldRoutes.js'; 
import storeRoutes from './routes/storeRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import seedRoutes from './routes/seedRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import cartRoutes from './routes/cartRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import paypalRoutes from './routes/paypalRoutes.js'
import payoutRoutes from './routes/payoutsRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import licenseRoutes from './routes/licenseRoutes.js';
import assetRoutes from './routes/assetRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import robloxRoutes from './routes/robloxRoutes.js';
import obfuscatorRoutes from './routes/obfuscatorRoutes.js';
import userRoutes from './routes/userRoutes.js';
import tierRoutes from './routes/tierRoutes.js';


console.log(`[CORS] Allowed Origins: ${allowedOrigins.join(', ')}`);

// ─── Rate Limiters ────────────────────────────────────────────────────────────
// Skip rate limiting entirely for localhost — makes local development frictionless.
const isLocalhost = (req) => {
  const ip = req.ip || req.connection.remoteAddress || '';
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
};

// Auth limiter: 10 attempts per 15 min per IP.
// Prevents brute-force on login/register/password-reset.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skip: isLocalhost,
  message: { message: 'Too many attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Order limiter: 20 checkout attempts per hour per IP.
// Prevents spam order creation that bloats the DB with pending rows.
const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  skip: isLocalhost,
  message: { message: 'Too many checkout attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API limiter: 200 requests per 15 min per IP.
// Loose enough that normal users never hit it; stops bots.
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  skip: isLocalhost,
  message: { message: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});



app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use((req, res, next) => {
  console.log(`[SERVER LOG] Received Request: ${req.method} ${req.originalUrl}`);
  next();
});

app.use(authMiddleware); // Apply the refreshAuth middleware globally

app.get('/', (req, res) => {
  res.send('API is running...');
});

app.use('/api/auth', authLimiter, authRoutes);       // strict: 10/15min
app.use('/api/orders', orderLimiter, orderRoutes);   // moderate: 20/hour
app.use('/api/roblox', authLimiter, robloxRoutes);   // strict: prevents verification spam

// General limiter on everything else
app.use('/api', generalLimiter);

app.use('/api', assetRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/attributes', attributeFieldRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/uploads', uploadRoutes);
// Seed routes are development-only. In production this block is skipped entirely
// so the route doesn't exist at all — not just 401, but a genuine 404.
if (process.env.NODE_ENV !== 'production') {
  app.use('/api/seed', seedRoutes);
}
app.use('/api/analytics', analyticsRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/paypal', paypalRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/licenses', licenseRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/obfuscator', obfuscatorRoutes);
app.use('/api/tiers', tierRoutes);
app.use('/api/users', userRoutes);

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  // Log all 500s — without this, errors are silent in Render's log stream.
  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} → ${statusCode}: ${err.message}`);
    if (err.stack) console.error(err.stack);
  }
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  });
});


export default app;