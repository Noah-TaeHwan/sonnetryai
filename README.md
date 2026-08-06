# sonnetryai

An AI-assisted writing platform prototype — a web workspace where drafting,
AI conversation, and authorship tracking live in one editor.

**Status: archived.** Built solo between July 2025 and May 2026; no longer
developed or deployed, and the `sonnetryai.com` domain has been retired. The
repository is kept public as a record of the product and the working process.
The production build passes as archived (`npm run build`, verified 2026-08-06).
Strict typecheck does not — the final commits include work-in-progress
emotion-analytics features, left as they were.

## What it does

- **Editor workspace** — project-based writing with a card-style editor,
  a focus mode with timer and writing statistics, dashboard view modes, and
  keyboard-shortcut help.
- **AI chat and ghost text** — a Claude-backed chat service with a
  context-awareness engine and response-quality management, plus inline
  ghost-text suggestions that adapt to the document being written.
- **Authorship tracking** — the editor distinguishes human-written from
  AI-generated text and reports the split per document.
- **Document import** — DOCX, Markdown, and plain-text import with automatic
  structure detection.
- **Korean / English UI** — full i18n via i18next; 1,235 translation keys in
  the English catalog, mirrored in Korean.
- **Accounts and billing wiring** — Supabase auth (email and OAuth) and a
  Lemon Squeezy webhook route for subscription billing.

## Stack

React 19 · React Router v7 (SSR) · TypeScript · Supabase (Postgres, Auth,
migrations and edge functions under `supabase/`) · Tailwind CSS + Radix UI ·
i18next · Vitest + Playwright · Vercel deploy scripts

## Where things live

| Area | Path |
|---|---|
| AI engines (chat, ghost text, context awareness, response quality) | `app/lib/` |
| Editor, authorship, focus-mode components | `app/components/editor/` |
| Routes (dashboard, editor, import, auth, settings, billing webhook) | `app/routes/` |
| Locale catalogs (ko / en) | `app/locales/` |
| Database schema and edge functions | `supabase/` |
| Operational scripts (env validation, i18n completion, deploys, audits) | `scripts/` |
| E2E specs | `e2e/` |

Vitest unit suites (including a dedicated AI-chat suite) and Playwright E2E
specs are present; they were not re-verified at archive time.

## Running it

```bash
cp .env.example .env   # fill in Supabase and Anthropic keys
npm install
npm run dev
```

`npm run build` produces the SSR build and `npm start` serves it. The app
expects a Supabase project provisioned from `supabase/` and an Anthropic API
key. The original hosted backend no longer exists, so the app does not run
against production data as-is.

## License

MIT. See [LICENSE](LICENSE).
