<p align="center">
  <img src="assets/brand/sonnetryai-logo.svg" width="420" alt="sonnetryai">
</p>

<p align="center"><em>Where your manuscript meets AI — and you can still see who wrote what.</em></p>

<p align="center">
  <a href="https://github.com/Noah-TaeHwan/sonnetryai/actions/workflows/ci.yml"><img src="https://github.com/Noah-TaeHwan/sonnetryai/actions/workflows/ci.yml/badge.svg" alt="build"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-8b5cf6" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/React-19-61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/React_Router-v7_SSR-f44250" alt="React Router v7">
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6" alt="TypeScript 5.8">
  <img src="https://img.shields.io/badge/Supabase-Postgres_%2B_Auth-3ecf8e" alt="Supabase">
</p>

## What is sonnetryai

`sonnetryai` is a prototype of an AI-assisted writing platform aimed at web
novel authors: upload a manuscript, keep drafting in a project-based editor,
talk to a Claude-backed writing partner that has read your work, accept
ghost-text continuations when you are stuck — and keep an authorship record of
which passages were written by you and which by the model.

**Status: archived.** Built solo with an AI-assisted workflow between July 2025
and May 2026; no longer developed or deployed, and the `sonnetryai.com` domain
has been retired. The repository is public as a record of the product and the
working process. The production build passes as archived (`npm run build`,
verified 2026-08-06); strict typecheck does not — the final commits include
work-in-progress emotion-analytics features, preserved as they were.

<p align="center">
  <img src="assets/screenshots/landing-hero.png" width="820" alt="Landing hero — Where Your Manuscript Meets AI Magic">
</p>

## Features

### Manuscript-aware AI chat
A chat service built on the Anthropic API with a **context-awareness engine**
(what project, document, and selection the author is in) and a **response
quality manager** that scores and retries weak model output. A dedicated
Vitest suite covers the chat pipeline's error scenarios.

### Ghost text
Inline continuations that learn the author's style and pick up where the
cursor stopped. Suggestions are rendered as ghost text in the editor and only
become "written" when accepted — which is what makes authorship tracking
possible.

### Authorship tracking
The editor distinguishes human-written from AI-generated text at the span
level, visualizes the split, and reports it per document — the feature the
product was named for: writing with a machine without losing the record of
who wrote what.

### Smart manuscript import
DOCX, Markdown, and plain-text import with automatic structure detection, so
an existing web-novel manuscript lands as organized chapters rather than one
wall of text.

### Focus mode and writing analytics
A distraction-free mode with a session timer, writing statistics, and
dashboard view modes. The final work-in-progress commits extend this into
emotion and pattern insights (emotion-detection and pattern-learning engines
plus insight cards), left unfinished by design.

### Korean / English throughout
Full i18n via i18next — 1,235 translation keys in the English catalog and
1,221 in Korean, including separately written landing copy for each locale.

### Accounts and billing wiring
Supabase auth (email and OAuth) with row-level-security-backed data access,
and a Lemon Squeezy webhook route wired for subscription billing with Free
and Pro plans on the landing page.

<p align="center">
  <img src="assets/screenshots/landing-features.png" width="820" alt="Feature cards — Smart Manuscript Analysis, Ghost Text, Authorship Ledger">
</p>

## Architecture notes

- **SSR from the start** — React Router v7 in framework mode; the same routes
  render on the server and hydrate on the client (`npm run build` emits a
  client bundle and a server bundle).
- **Engines as plain modules** — the interesting logic lives in `app/lib/` as
  framework-free TypeScript (`ghost-text-engine`, `context-awareness-engine`,
  `ai-response-quality-manager`, `emotion-detection-engine`,
  `pattern-learning-engine`, `smart-import`), consumed by React through thin
  hooks. Most have colocated tests under `app/lib/__tests__/`.
- **Graceful degradation is real** — `graceful-degradation.ts` keeps the UI
  alive when backend keys are absent. The screenshots on this page are the
  archived build running with **no environment configured at all**.
- **An unusually thick script belt** — `scripts/` holds the operational tools
  the product ran on: env validation, OAuth config validation, i18n
  completion checks, deploys, dependency audits, license checks, and data
  migrations. `package.json` is the index.

## Where things live

| Area | Path |
|---|---|
| AI engines (chat, ghost text, context awareness, quality, emotion) | `app/lib/` |
| Editor, authorship, focus-mode, insight-card components | `app/components/editor/` |
| Routes (dashboard, editor, import, auth, settings, billing webhook) | `app/routes/` |
| Locale catalogs (ko / en) | `app/locales/` |
| Database schema, migrations, edge functions | `supabase/` |
| Operational scripts | `scripts/` |
| Unit / integration suites and Playwright E2E specs | `app/**/__tests__/`, `e2e/` |

## Running it

```bash
cp .env.example .env   # fill in Supabase and Anthropic keys
npm install
npm run dev            # http://localhost:5173
```

`npm run build` produces the SSR build and `npm start` serves it. The app
expects a Supabase project provisioned from `supabase/` and an Anthropic API
key. The original hosted backend no longer exists, so nothing here connects to
production data — without any env at all, the landing page still renders via
the graceful-degradation layer.

Useful scripts: `npm run test` (Vitest), `npm run test:ai-chat` (chat-pipeline
suite), `npm run test:e2e` (Playwright), `npm run i18n:analyze` (translation
completeness), `npm run env:validate`.

## Provenance and publication notes

- Solo project, July 2025 – May 2026, built with an AI-assisted workflow.
- Before open-sourcing (2026-08-06), the history was rewritten with
  `git filter-repo` to remove committed environment files, and every revision
  was re-scanned for secret patterns; the hosted Supabase project behind the
  old keys no longer exists.
- Test suites and Playwright specs are preserved but were not re-verified at
  archive time; claims above are limited to what was re-run on the archive
  date.

## License

MIT. See [LICENSE](LICENSE).
