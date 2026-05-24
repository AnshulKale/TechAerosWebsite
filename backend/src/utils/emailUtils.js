import nodemailer from 'nodemailer';

// ─── Transporter ─────────────────────────────────────────────────────────────
// One shared transporter for the process lifetime. Gmail SMTP with an App
// Password — no custom domain required. The App Password is a Google-issued
// 16-char credential that bypasses Google's normal OAuth flow and works even
// with 2FA enabled. It should be stored in EMAIL_PASS (never committed to git).
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true, // SSL — more reliable on cloud hosts than port 587 STARTTLS
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  connectionTimeout: 10000, // fail fast instead of hanging indefinitely
  greetingTimeout: 10000,
  socketTimeout: 10000,
});

// ─── Base layout ─────────────────────────────────────────────────────────────
// Every email is wrapped in this shell for consistent branding.
// `content` is raw HTML inserted into the card body.
const layout = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TechAeros</title>
</head>
<body style="margin:0;padding:0;background-color:#0f0f0f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0f0f0f;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:560px;background-color:#1a1a1a;border-radius:12px;border:1px solid #2a2a2a;overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="padding:32px 40px 24px;border-bottom:1px solid #2a2a2a;">
              <span style="font-size:22px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">
                Tech<span style="color:#6366f1;">Aeros</span>
              </span>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 40px;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px 28px;border-top:1px solid #2a2a2a;">
              <p style="margin:0;font-size:12px;color:#555;line-height:1.6;">
                You're receiving this because you have an account at TechAeros.
                If you didn't request this, you can safely ignore this email.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

// ─── Templates ───────────────────────────────────────────────────────────────

/** Order confirmation — sent to the buyer after a successful payment. */
const orderConfirmationTemplate = ({ name, orderId, items, total }) => {
  // Build a row for each purchased item
  const itemRows = items.map(item => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #2a2a2a;color:#ccc;font-size:14px;">
        ${item.name}
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #2a2a2a;color:#ccc;font-size:14px;text-align:right;white-space:nowrap;">
        ${item.price === 0 ? '<span style="color:#6366f1;font-weight:600;">Free</span>' : `$${Number(item.price).toFixed(2)}`}
      </td>
    </tr>
  `).join('');

  return layout(`
    <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">Order confirmed ✓</h1>
    <p style="margin:0 0 28px;font-size:15px;color:#888;">Thanks, ${name}! Your items are ready to download.</p>

    <!-- Order ID -->
    <p style="margin:0 0 20px;font-size:13px;color:#555;">
      Order <span style="color:#aaa;font-family:monospace;">#${orderId}</span>
    </p>

    <!-- Items table -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <thead>
        <tr>
          <th style="padding:8px 0;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#555;text-align:left;font-weight:600;">Item</th>
          <th style="padding:8px 0;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#555;text-align:right;font-weight:600;">Price</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
        <tr>
          <td style="padding:14px 0 0;font-size:14px;font-weight:700;color:#fff;">Total</td>
          <td style="padding:14px 0 0;font-size:14px;font-weight:700;color:#fff;text-align:right;">
            ${total === 0 ? '<span style="color:#6366f1;">Free</span>' : `$${Number(total).toFixed(2)}`}
          </td>
        </tr>
      </tbody>
    </table>

    <!-- CTA -->
    <a href="${process.env.FRONTEND_URL}/purchases"
       style="display:inline-block;background-color:#6366f1;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;letter-spacing:0.01em;">
      View My Purchases →
    </a>
  `);
};

/** Password reset — sent when a user requests a reset link. */
const passwordResetTemplate = ({ name, resetUrl }) => layout(`
  <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">Reset your password</h1>
  <p style="margin:0 0 28px;font-size:15px;color:#888;">
    Hey ${name}, we got a request to reset your TechAeros password.
    Click the button below — this link expires in <strong style="color:#ccc;">1 hour</strong>.
  </p>

  <a href="${resetUrl}"
     style="display:inline-block;background-color:#6366f1;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;letter-spacing:0.01em;">
    Reset Password →
  </a>

  <p style="margin:28px 0 0;font-size:13px;color:#555;line-height:1.6;">
    If the button doesn't work, paste this URL into your browser:<br />
    <span style="color:#6366f1;word-break:break-all;">${resetUrl}</span>
  </p>

  <p style="margin:20px 0 0;font-size:13px;color:#555;">
    If you didn't request a password reset, no action is needed — your account is safe.
  </p>
`);

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Low-level send helper. Wraps nodemailer.sendMail in a try/catch so that
 * a failed email never crashes the calling request — order confirmations should
 * not roll back a completed payment just because Gmail had a hiccup.
 *
 * @param {{ to: string, subject: string, html: string }} options
 */
export const sendEmail = async ({ to, subject, html }) => {
  try {
    console.log(`[EMAIL] Attempting to send "${subject}" to ${to} via ${process.env.EMAIL_USER}`);
    await transporter.sendMail({
      from: `"TechAeros" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`[EMAIL] Successfully sent "${subject}" to ${to}`);
  } catch (err) {
    // Log but never throw — email failure must not affect the caller's response.
    console.error(`[EMAIL] Failed to send "${subject}" to ${to}:`, err.message);
  }
};

/**
 * Sends an order confirmation email to the buyer.
 *
 * @param {{ to: string, name: string, orderId: number, items: Array<{name:string,price:number}>, total: number }} opts
 */
export const sendOrderConfirmation = ({ to, name, orderId, items, total }) => {
  return sendEmail({
    to,
    subject: `Your TechAeros order #${orderId} is confirmed`,
    html: orderConfirmationTemplate({ name, orderId, items, total }),
  });
};

/**
 * Sends a password reset email.
 *
 * @param {{ to: string, name: string, resetUrl: string }} opts
 */
export const sendPasswordResetEmail = ({ to, name, resetUrl }) => {
  return sendEmail({
    to,
    subject: 'Reset your TechAeros password',
    html: passwordResetTemplate({ name, resetUrl }),
  });
};
