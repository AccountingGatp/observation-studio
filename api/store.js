// Client / review / chat storage in Neon Postgres (added from Vercel: Storage -> Neon, which sets DATABASE_URL).
// Tables are created automatically on first use. Without a database this returns 501 and the
// dashboard saves in the browser instead. Only compact review data is stored: no ledger files, no Word files.
import { neon } from '@neondatabase/serverless';

const URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const sql = URL ? neon(URL) : null;
let ready = null;
function init() {
  if (!ready) ready = (async () => {
    await sql`CREATE TABLE IF NOT EXISTS clients (id text PRIMARY KEY, name text NOT NULL, notes text DEFAULT '', created_at timestamptz DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS reports (id text PRIMARY KEY, client_id text NOT NULL REFERENCES clients(id) ON DELETE CASCADE, title text, period_from text, period_to text, mode text, file_name text, summary jsonb, data jsonb, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS chats (id bigserial PRIMARY KEY, report_id text NOT NULL REFERENCES reports(id) ON DELETE CASCADE, role text NOT NULL, content text NOT NULL, created_at timestamptz DEFAULT now())`;
    await sql`CREATE INDEX IF NOT EXISTS reports_client_idx ON reports(client_id)`;
    await sql`CREATE INDEX IF NOT EXISTS chats_report_idx ON chats(report_id)`;
  })().catch(e => { ready = null; throw e; });
  return ready;
}
const sid = v => String(v || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 64);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const pass = process.env.APP_PASSWORD;
  if (!pass || req.headers['x-app-password'] !== pass) return res.status(401).json({ error: 'Wrong or missing team password.' });
  if (!sql) return res.status(501).json({ error: 'Storage is not configured: add a Neon database to this Vercel project.' });

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  try {
    await init();
    switch (b.action) {
      case 'listClients': {
        const clients = await sql`SELECT id, name, notes, created_at FROM clients ORDER BY lower(name)`;
        const reports = await sql`SELECT id, client_id, title, period_from, period_to, mode, file_name, summary, created_at, updated_at FROM reports ORDER BY created_at DESC`;
        return res.json({ clients, reports });
      }
      case 'saveClient': {
        const c = b.client || {}, id = sid(c.id), name = String(c.name || '').trim().slice(0, 200), notes = String(c.notes || '').slice(0, 500);
        if (!id || !name) return res.status(400).json({ error: 'Client name is required.' });
        const [row] = await sql`INSERT INTO clients (id, name, notes) VALUES (${id}, ${name}, ${notes})
          ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, notes = EXCLUDED.notes RETURNING id, name, notes, created_at`;
        return res.json(row);
      }
      case 'deleteClient':
        await sql`DELETE FROM clients WHERE id = ${sid(b.id)}`; // reviews and chats go with it (ON DELETE CASCADE)
        return res.json({ ok: true });
      case 'getReport': {
        const [row] = await sql`SELECT * FROM reports WHERE id = ${sid(b.id)}`;
        return res.json(row || null);
      }
      case 'saveReport': {
        const r = b.report || {}, id = sid(r.id), cid = sid(r.client_id);
        if (!id || !cid) return res.status(400).json({ error: 'Review id and client are required.' });
        const [row] = await sql`INSERT INTO reports (id, client_id, title, period_from, period_to, mode, file_name, summary, data, created_at, updated_at)
          VALUES (${id}, ${cid}, ${r.title || ''}, ${r.period_from || ''}, ${r.period_to || ''}, ${r.mode || ''}, ${r.file_name || ''}, ${JSON.stringify(r.summary || {})}::jsonb, ${JSON.stringify(r.data || {})}::jsonb, COALESCE(${r.created_at || null}::timestamptz, now()), now())
          ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, period_from = EXCLUDED.period_from, period_to = EXCLUDED.period_to, mode = EXCLUDED.mode,
            file_name = EXCLUDED.file_name, summary = EXCLUDED.summary, data = EXCLUDED.data, updated_at = now()
          RETURNING id, client_id, title, period_from, period_to, mode, file_name, summary, created_at, updated_at`;
        return res.json(row);
      }
      case 'deleteReport':
        await sql`DELETE FROM reports WHERE id = ${sid(b.id)}`;
        return res.json({ ok: true });
      case 'listChat':
        return res.json(await sql`SELECT role, content, created_at FROM chats WHERE report_id = ${sid(b.report_id)} ORDER BY id`);
      case 'addChat':
        await sql`INSERT INTO chats (report_id, role, content) VALUES (${sid(b.report_id)}, ${b.role === 'user' ? 'user' : 'assistant'}, ${String(b.content || '').slice(0, 8000)})`;
        return res.json({ ok: true });
      default:
        return res.status(400).json({ error: 'Unknown action' });
    }
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
