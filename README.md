# Observation Studio · GATP Solutions

A client workspace for General Ledger reviews:

- **Clients** – create clients; each keeps its reviews, findings, documents tracker, vendor list and chat history.
- **Reviews** – upload a QuickBooks General Ledger (.xlsx / .xls / .csv), choose **Use AI** (ChatGPT writes the observations) or **Use local** (built-in templates), then download the Word report in the GATP Observation format and the Vendor List (.xlsx).
- **Ask the ledger** – chat about the uploaded ledger. Only small lookup results go to ChatGPT, never the file.
- **Client name** – read from the ledger automatically when you upload; change it or type it if the ledger has none. The review is saved under that client (created if new).

## Storage (Neon Postgres)

Only compact review data is stored (about 60–100 KB per review). Ledger files and Word/Excel files are **not** stored; reports are rebuilt from the saved data when you download them.

1. Vercel → your project → **Storage** → **Create Database** → **Neon** (free plan is enough) → connect it to this project.
   This adds `DATABASE_URL` automatically.
2. Redeploy. Tables are created on first use; there is no SQL to run.

Without a database the app still works and saves clients in the browser you are using (a yellow note says so).

## Environment variables

| Name | Required | Notes |
|---|---|---|
| `OPENAI_API_KEY` | for Use AI and chat | your OpenAI key |
| `APP_PASSWORD` | yes | team login password |
| `DATABASE_URL` | for shared storage | added by the Vercel Neon integration |
| `OPENAI_MODEL` | no | defaults to `gpt-4o-mini` |

After adding or changing variables, click **Redeploy**.

## Files

```
public/index.html   the whole dashboard (runs in the browser)
api/login.js        checks APP_PASSWORD
api/chat.js         calls OpenAI with OPENAI_API_KEY (needs the team password)
api/store.js        clients / reviews / chats in Neon (needs the team password)
```
