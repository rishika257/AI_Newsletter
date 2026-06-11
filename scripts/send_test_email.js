const nodemailer = require('nodemailer');
const crypto = require('crypto');

const to = process.argv[2];
const email = to;
if (!to) {
  console.error('Usage: node scripts/send_test_email.js you@example.com');
  process.exit(1);
}

const UNSUBSCRIBE_SECRET = process.env.UNSUBSCRIBE_SECRET || process.env.EMAIL_FROM || 'default-unsubscribe-secret';
const normalized = email.trim().toLowerCase();
const payload = Buffer.from(normalized, 'utf8').toString('base64url');
const signature = crypto.createHmac('sha256', UNSUBSCRIBE_SECRET).update(normalized).digest('base64url');
const token = `${payload}.${signature}`;
const base = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || 'http://localhost:3000';
const root = base.startsWith('http') ? base : `https://${base}`;
const unsubscribeUrl = `${root}/unsubscribe?token=${encodeURIComponent(token)}`;

if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
  console.error('Set GMAIL_USER and GMAIL_APP_PASSWORD environment variables to send email.');
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const html = `
  <p>Hello — this is a test newsletter.</p>
  <p>To stop receiving, click <a href="${unsubscribeUrl}">Unsubscribe</a>.</p>
  <p style="font-size:12px;color:#888;">Sent: ${date}</p>
`;

(async () => {
  try {
    const info = await transporter.sendMail({
      from: `"${process.env.EMAIL_FROM || 'Meridian'}" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `Test Newsletter · ${date}`,
      html,
    });
    console.log('Email sent:', info.messageId || info.response);
    console.log('Unsubscribe link:', unsubscribeUrl);
  } catch (err) {
    console.error('Send failed:', err);
    process.exit(1);
  }
})();
