import { Resend } from 'resend';

// ─── Client ───────────────────────────────────────────────────────────────────
// Resend sends via HTTP (port 443) so it works on any hosting provider
// regardless of SMTP port restrictions. One shared instance for the process.
const resend = new Resend(process.env.RESEND_API_KEY);

// The verified "from" address configured in Resend (e.g. noreply@techaeros.online).
// Set this as RESEND_FROM in your environment variables.
const FROM = process.env.RESEND_FROM || 'TechAeros <onboarding@resend.dev>';

// ─── Base layout ─────────────────────────────────────────────────────────────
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

const orderConfirmationTemplate = ({ name, orderId, items, total }) => {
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

    <p style="margin:0 0 20px;font-size:13px;color:#555;">
      Order <span style="color:#aaa;font-family:monospace;">#${orderId}</span>
    </p>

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

    <a href="${process.env.FRONTEND_URL}/purchases"
       style="display:inline-block;background-color:#6366f1;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;letter-spacing:0.01em;">
      View My Purchases →
    </a>
  `);
};

const emailVerificationTemplate = ({ name, otp }) => layout(`
  <h1 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#ffffff;">Verify your email</h1>
  <p style="margin:0 0 28px;font-size:15px;color:#888;">
    Hey ${name}! Enter the code below to confirm your email address.
    It expires in <strong style="color:#ccc;">15 minutes</strong>.
  </p>

  <div style="background-color:#111;border:1px solid #2a2a2a;border-radius:10px;padding:28px;text-align:center;margin-bottom:28px;">
    <span style="font-size:40px;font-weight:700;letter-spacing:12px;color:#6366f1;font-family:monospace;">
      ${otp}
    </span>
  </div>

  <p style="margin:0;font-size:13px;color:#555;line-height:1.6;">
    If you didn't create a TechAeros account, you can safely ignore this email.
  </p>
`);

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

export const sendEmail = async ({ to, subject, html }) => {
  try {
    console.log(`[EMAIL] Attempting to send "${subject}" to ${to}`);
    await resend.emails.send({ from: FROM, to, subject, html });
    console.log(`[EMAIL] Successfully sent "${subject}" to ${to}`);
  } catch (err) {
    console.error(`[EMAIL] Failed to send "${subject}" to ${to}:`, err.message);
  }
};

export const sendOrderConfirmation = ({ to, name, orderId, items, total }) =>
  sendEmail({
    to,
    subject: `Your TechAeros order #${orderId} is confirmed`,
    html: orderConfirmationTemplate({ name, orderId, items, total }),
  });

export const sendPasswordResetEmail = ({ to, name, resetUrl }) =>
  sendEmail({
    to,
    subject: 'Reset your TechAeros password',
    html: passwordResetTemplate({ name, resetUrl }),
  });

export const sendEmailVerificationOtp = ({ to, name, otp }) =>
  sendEmail({
    to,
    subject: 'Your TechAeros verification code',
    html: emailVerificationTemplate({ name, otp }),
  });
