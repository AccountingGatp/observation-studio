// Vercel serverless function: forwards the dashboard's request to OpenAI.
// The API key lives only in Vercel's environment variables (OPENAI_API_KEY).
const MAX_BODY_CHARS = 400_000; // keeps one request well under OpenAI and Vercel limits

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: { message: 'Method not allowed' } });
  }

  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(500).json({ error: { message: 'OPENAI_API_KEY is not set in the Vercel environment variables.' } });

  // Optional team password, so strangers who find the URL cannot spend your OpenAI credit.
  const pass = process.env.APP_PASSWORD;
  if (!pass || req.headers['x-app-password'] !== pass) {
    return res.status(401).json({ error: { message: 'Wrong or missing team password.' } });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const messages = Array.isArray(body.messages) ? body.messages.slice(0, 4) : null;
  if (!messages || !messages.length) return res.status(400).json({ error: { message: 'No messages supplied.' } });
  if (JSON.stringify(messages).length > MAX_BODY_CHARS) {
    return res.status(413).json({ error: { message: 'The report data is too large. Untick some observations and try again.' } });
  }

  // The model is chosen only on the server.
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages,
        temperature: typeof body.temperature === 'number' ? body.temperature : 0.3,
        response_format: { type: 'json_object' },
        max_tokens: 3000, // caps the cost of any single call
      }),
    });
    const data = await r.json();
    return res.status(r.status).json(data);
  } catch (e) {
    return res.status(502).json({ error: { message: 'Could not reach OpenAI: ' + e.message } });
  }
}
