// Checks the team password (APP_PASSWORD) before the dashboard opens.
import { timingSafeEqual } from 'crypto';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const pass = process.env.APP_PASSWORD;
  if (!pass) return res.status(500).json({ error: 'APP_PASSWORD is not set in the Vercel environment variables.' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const a = Buffer.from(String(body.password || '')), b = Buffer.from(pass);
  const ok = a.length === b.length && timingSafeEqual(a, b);
  if (!ok) return res.status(401).json({ error: 'Incorrect password. Please try again.' });
  return res.status(200).json({ ok: true });
}
