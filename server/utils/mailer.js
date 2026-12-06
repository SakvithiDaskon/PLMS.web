import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    throw new Error('SMTP credentials (SMTP_USER / SMTP_PASS) are not configured.');
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass
    }
  });

  return transporter;
}

export async function sendPasswordResetEmail({ to, studentName, resetUrl }) {
  const from = process.env.EMAIL_FROM || `PLMS Support <${process.env.SMTP_USER}>`;
  const safeName = studentName || 'Student';

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #f4f8fc; padding: 24px;">
      <div style="background: #ffffff; border-radius: 16px; border: 1px solid #c0d9ec; overflow: hidden; box-shadow: 0 4px 16px rgba(0,49,83,0.08);">
        <div style="background: linear-gradient(90deg, #002f5a, #004884); padding: 24px 28px; color: #ffffff;">
          <h1 style="margin: 0; font-size: 20px; font-weight: 800;">PLMS Student Portal</h1>
          <p style="margin: 4px 0 0; font-size: 13px; color: #cfe5f7;">Password Reset Request</p>
        </div>
        <div style="padding: 28px; color: #1e293b; font-size: 14px; line-height: 1.6;">
          <p style="margin-top: 0;">Hello <strong>${safeName}</strong>,</p>
          <p>We received a request to reset the password for your PLMS student account. Click the button below to choose a new password:</p>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${resetUrl}" style="display: inline-block; background: #003153; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 10px;">
              Reset My Password
            </a>
          </div>
          <p style="font-size: 12px; color: #64748b;">
            This link will expire in <strong>30 minutes</strong> and can only be used once. If you did not request a password reset, you can safely ignore this email.
          </p>
          <p style="font-size: 11px; color: #94a3b8; word-break: break-all; margin-top: 20px; padding-top: 14px; border-top: 1px solid #e2e8f0;">
            If the button doesn&apos;t work, copy and paste this link into your browser:<br />
            <a href="${resetUrl}" style="color: #0284c7;">${resetUrl}</a>
          </p>
        </div>
      </div>
    </div>
  `;

  const text = `Hello ${safeName},\n\nWe received a request to reset your PLMS student account password.\nOpen this link to set a new password (expires in 30 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`;

  const client = getTransporter();
  return client.sendMail({
    from,
    to,
    subject: 'PLMS - Reset Your Student Account Password',
    text,
    html
  });
}
