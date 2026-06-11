const crypto = require('crypto');

const email = process.argv[2] || 'test@example.com';
const UNSUBSCRIBE_SECRET = process.env.UNSUBSCRIBE_SECRET || process.env.EMAIL_FROM || 'default-unsubscribe-secret';
const normalized = email.trim().toLowerCase();
const payload = Buffer.from(normalized, 'utf8').toString('base64url');
const signature = crypto.createHmac('sha256', UNSUBSCRIBE_SECRET).update(normalized).digest('base64url');
const token = `${payload}.${signature}`;
const base = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || 'http://localhost:3000';
const root = base.startsWith('http') ? base : `https://${base}`;
const url = `${root}/unsubscribe?token=${encodeURIComponent(token)}`;

console.log('EMAIL:', email);
console.log('TOKEN:', token);
console.log('UNSUBSCRIBE URL:', url);
