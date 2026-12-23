# ankommen

**German paperwork for international students, explained in English, with every answer quoting the official source.**

Registering your address (Anmeldung), your student residence permit, health insurance, the Rundfunkbeitrag, your tax ID, Wohngeld and how much you may work. ankommen answers in plain English, starting with Marburg, and every statement links to the sentence on the official page it comes from.

- **Answers only from official pages.** The knowledge base is a snapshot of 21 pages from the city of Marburg, Philipps-Universität Marburg, the Federal Central Tax Office, the Beitragsservice, the Deutsches Studierendenwerk and federal law (`sources.yaml`). Claude answers with [citations](https://platform.claude.com/docs/en/build-with-claude/citations) on those documents, so each footnote shows the exact German passage and a link.
- **Fills in the German form.** The landlord confirmation (Wohnungsgeberbestätigung) you need for the Anmeldung: answer in English, download Marburg's official PDF filled in, and your landlord signs it. It runs in the browser; nothing you type is sent anywhere.
- **Keeps itself current.** A weekly workflow re-reads every official page and opens a pull request when one changes, so answers are re-checked against the new text.

Legal information, not legal advice: for an individual case, ask the office or a counselling service.

## Run it

```bash
npm install
cp .env.example .env.local      # add your ANTHROPIC_API_KEY
npm run dev                     # http://localhost:3000
npm test                        # answer footnotes and the PDF filler
```

Refresh the snapshots by hand with `python scripts/refresh.py` (needs `pyyaml trafilatura pdfplumber truststore`).

## Deploy

Import the repository in Vercel and set `ANTHROPIC_API_KEY` in the project's environment variables. Questions are rate-limited per visitor (`ASK_LIMIT_PER_HOUR`, default 30).

## How it works

`app/api/ask/route.ts` sends every snapshot as a plain-text document with citations enabled (cached, so repeat questions are cheap) to `claude-opus-5-5`, with server-side refusal fallback. `lib/answer.ts` turns the cited text blocks into numbered footnotes that keep the quoted sentences.

MIT licensed. Official texts belong to their publishers and are quoted for reference.
