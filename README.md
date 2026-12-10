# Observation Studio

Upload a QuickBooks General Ledger export and get an animated review dashboard, ranked observations with GL evidence, a ChatGPT-written client report (Word) and an evidence workbook (Excel).

## Structure

```
public/index.html   the dashboard (parsing, checks, charts and exports run in the browser)
api/chat.js         serverless function that calls OpenAI with the key from env vars
vercel.json         serves /public, gives the function up to 60 s
```

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel: **Add New → Project**, import the repo. Framework preset: **Other**. No build command needed.
3. **Settings → Environment Variables**, add:
   | Name | Value | Required |
   |---|---|---|
   | `OPENAI_API_KEY` | your OpenAI key | yes |
   | `APP_PASSWORD` | a team password | recommended |
   | `OPENAI_MODEL` | e.g. `gpt-4o-mini` | optional |
4. Deploy (or **Redeploy** after changing env vars, since they apply to new deployments only).

Open the site, drop in a General Ledger, enter the team password in the ChatGPT panel and click **Write report with ChatGPT**.

## Local testing

```
npm i -g vercel
cp .env.example .env.local   # fill in your key
vercel dev
```

## Notes

- The ledger file itself never leaves the browser. Only the summary figures and the observations (with up to 8 evidence rows each) are sent to `/api/chat`, then to OpenAI.
- If the request times out on large ledgers, raise `maxDuration` in `vercel.json` (your Vercel plan sets the ceiling), or untick low-priority observations before sending.
