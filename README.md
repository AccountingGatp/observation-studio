# Observation Studio · GATP Solutions

Sign in, choose **Use AI** or **Use local**, upload a QuickBooks General Ledger, and download a client-ready observation report (Word) plus an evidence workbook (Excel).

- **Use AI**: the checks run in the browser, then ChatGPT (via `/api/chat`, key on the server) writes the executive summary and every observation.
- **Use local**: the checks and the report text are produced in the browser from built-in templates. Nothing is sent to OpenAI.

## Files

```
public/index.html   login, dashboard, checks, charts, Word/Excel export
api/login.js        checks the team password (APP_PASSWORD)
api/chat.js         calls OpenAI with OPENAI_API_KEY (requires the team password)
vercel.json         serves /public, gives functions up to 60 s
```

## Environment variables (Vercel → Settings → Environment Variables)

| Name | Required | Notes |
|---|---|---|
| `OPENAI_API_KEY` | yes (for Use AI) | your OpenAI key |
| `APP_PASSWORD` | yes | the login password for your team |
| `OPENAI_MODEL` | no | defaults to `gpt-4o-mini` |

After adding or changing variables, click **Redeploy**.

## Local testing

```
npm i -g vercel
cp .env.example .env.local   # fill in values
vercel dev
```
