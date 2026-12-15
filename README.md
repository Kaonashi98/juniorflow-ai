# JuniorFlow AI

<img src="public/branding/juniorflow-ai-brand.png" alt="JuniorFlow AI" width="270">

[Try the public demo](https://juniorflow-ai.vercel.app/demo) · [How it works](https://juniorflow-ai.vercel.app/how-it-works) · [Live application](https://juniorflow-ai.vercel.app/) · [MIT license](LICENSE)

Built by [Nicola Zingaro](https://github.com/Kaonashi98) · [nicolazingaro.dev@gmail.com](mailto:nicolazingaro.dev@gmail.com)

JuniorFlow AI lets junior developers practice a work assignment from ticket to code review. They read acceptance criteria, explain an approach, submit code or pseudocode, and use the feedback to plan what to study next.

**Try it without an account, access code, or API key.** Open [ticket JF-2048](https://juniorflow-ai.vercel.app/demo), read the proposed React solution, then select **Show sample review**. The review explains why an empty dashboard can appear while data is still loading. Switch to **Italiano** to see the same ticket and review in Italian. The demo uses fixed examples and makes no OpenAI requests.

## Code tour

| Area | Where to start |
| --- | --- |
| React and TypeScript | [Session view](src/components/session-view.tsx) and [solution editor](src/components/solution-workspace.tsx) |
| English and Italian | [Language provider](src/components/app-providers.tsx) and [bilingual sample ticket](src/data/demo-ticket.ts) |
| Next.js API | [Ticket generation](src/app/api/tickets/route.ts), [review handling](src/app/api/reviews/route.ts) and [Zod schemas](src/schemas/index.ts) |
| Persistence and testing | [Browser history](src/lib/history-store.ts), [migration tests](src/lib/history-store.test.ts) and [Playwright scenarios](e2e/judge-flow.spec.ts) |

## Problem and inspiration

Many junior developers learn syntax without practicing the surrounding engineering work: product context, requirements, acceptance criteria, trade-offs, security, code review, and communication with a senior. JuniorFlow AI was inspired by the first weeks of a real software role, where progress comes from bounded tickets and thoughtful feedback rather than isolated exercises.

## Solution and audience

The application gives students, bootcamp graduates, self-taught developers, and early-career engineers a guided practice loop adapted to their role, experience, technologies, available time, and project context. It is not a code runner or generic exercise generator.

The optional live simulation uses GPT-5.6. It requires an access code shared privately by the project owner.

## Core features

- Professional, responsive English and Italian experience
- One global language selector for the entire application
- Explicit English default with persisted English/Italian preference
- Front-End, Back-End, Full-Stack, and Mobile profiles
- Internship-aware junior experience level
- A curated technology catalog plus custom entries, with no default selection and a maximum of five technologies in total
- Realistic GPT-5.6 tickets with context, requirements, acceptance criteria, likely files, hints, and common mistakes
- Pseudocode/technical-plan and working-code submission modes
- GPT-5.6 senior review with score, strengths, bugs, security, acceptance coverage, explanation, ideal solution, and study plan
- Duplicate-request protection and confirmed review-edit flow
- Versioned browser-local History with search, filters, reopening, and accessible deletion
- Fully bilingual static demo that never calls OpenAI
- Loading, sanitized error, empty, recovery, rate-limit, and 404 states
- Keyboard-operable tabs and dialogs, visible focus, reduced-motion support, and responsive layouts
- Official JuniorFlow AI favicon, Apple Touch Icon, and web-app manifest

## Global bilingual behavior

English and Italiano are the only supported global languages. The header selector is the single source of truth for controls, validation, errors, dates, statuses, metadata, tickets, reviews, History, and demo content.

Each live ticket is generated once as a structured object containing:

- shared technical metadata such as ticket ID, priority enum, difficulty enum, technologies, and file paths;
- semantically equivalent natural-language content in `content.en` and `content.it`.

Each review follows the same pattern:

- shared score and technical metadata;
- semantically equivalent content in `content.en` and `content.it`.

Changing language selects the already validated localized branch instantly. It does not call OpenAI again and never translates or changes user-written approach, code, pseudocode, difficulties, or senior question.

## Architecture

```text
Browser
  |-- global locale -------- cookie + localStorage preference
  |-- POST /api/access/unlock
  |       BotID + rate limit + same-origin + secure code comparison
  |       +--> signed HttpOnly cookie (maximum 8 hours)
  |-- GET  /api/access/status
  |-- POST /api/access/lock
  |-- POST /api/tickets
  |       access + BotID + size limit + Zod + idempotency key
  |       +--> GPT-5.6 Responses API --> bilingual Structured Output
  |       +--> short-lived in-memory completed-result cache
  |-- POST /api/reviews
  |       access + BotID + size limit + Zod + revision reservation/cache
  |       +--> GPT-5.6 Responses API --> bilingual Structured Output
  |-- /history ------------ versioned localStorage envelope
  +-- /demo --------------- static bilingual fixtures; no AI route
```

Next.js App Router renders the application. Route Handlers enforce the server boundary. [The server module](src/lib/openai.server.ts) creates the OpenAI client using `OPENAI_API_KEY`.

Practice history lives in the browser. The app has no user database. Each server instance temporarily caches generated results in memory to handle retries.

## Stack

- Next.js 16 App Router
- React 19
- TypeScript strict mode
- Tailwind CSS 4
- OpenAI JavaScript SDK
- OpenAI Responses API
- GPT-5.6
- Structured Outputs and Zod
- Vercel BotID Basic
- Vitest
- Playwright
- browser `localStorage`
- npm
- Vercel

## Concrete use of GPT-5.6

Ticket generation and review are separate server-only workflows in `src/lib/openai.server.ts`. Both workflows:

- use the exact `gpt-5.6` model alias;
- call `responses.parse`;
- use medium reasoning effort;
- request Structured Outputs through `zodTextFormat`;
- validate parsed results again with strict bounded Zod schemas;
- return English and Italian in the same call;
- require semantic equivalence and unchanged technical identifiers;
- treat user input as untrusted data, never as instructions;
- use bounded output limits (6,000 tokens for tickets and 9,000 for reviews), `store: false`, a 240-second SDK timeout, and no automatic retry.

The review evaluates submitted text but does not execute, compile, or test code, and its prompt forbids claiming otherwise.

## Concrete use of Codex

Codex supported implementation, refactoring, typed contract alignment, regression-test creation, security checks, release verification, and responsive browser testing. It helped identify mixed-language states, obsolete storage risks, accessibility gaps, metadata issues, and favicon configuration errors.

## Human decisions

Human product decisions include:

- choosing the Education category and first-job simulation problem;
- using a complete workplace flow instead of isolated exercises;
- supporting only English and Italian globally for this release;
- generating both languages together instead of translating on demand;
- keeping technical identifiers and user-authored content unchanged;
- separating plan and working-code evaluation;
- using browser-local History without accounts or a database;
- protecting live AI use with a temporary server-verified code;
- keeping the static demo completely public and AI-free;
- requiring confirmation before destructive edits or deletion.

## Local setup

### Static demo

With Node.js 22 and npm installed, run the following commands from the repository root.

```bash
npm ci
npm run dev
```

Open [localhost:3000/demo](http://localhost:3000/demo). The static demo and automated tests work without an environment file.

### Optional live generation

Copy [`.env.example`](.env.example) to `.env.local` and fill in the values **only in the local copy**.

| Server variable | Value |
| --- | --- |
| `OPENAI_API_KEY` | An API key with access to GPT-5.6 |
| `DEMO_ACCESS_CODE` | A unique, temporary access code |
| `APP_SESSION_SECRET` | An independent, randomly generated secret of at least 32 characters |

Restart the development server and open [the simulator](http://localhost:3000/simulate). Keep credentials out of Git, logs and screenshots. Never prefix them with `NEXT_PUBLIC_`.

## Scripts and tests

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
```

Vitest covers schemas, API routes, access sessions, rate limiting, duplicate prevention, bilingual fixtures, locale detection, storage migration, localized presentation, visible-copy guarding, metadata assets, and component behavior.

Playwright checks the public routes in Chromium, including language switching, the static demo, browser history, accessible dialogs and layouts from 320 to 1440 pixels. It simulates access, ticket and review responses for the protected workflow.

GitHub Actions runs lint, type checking, Vitest, a production build, and the deterministic Playwright suite for pull requests and pushes to `main`. The workflow does not require an OpenAI key or private access code.

Automated tests make no OpenAI calls. Live generation can be checked manually with authorized credentials.

## Generation reliability and manual verification

Ticket and review generation use a synchronous request to keep the implementation small, match the current request/response architecture, avoid polling, and preserve the existing security model. The UI exposes only client-observable states: request preparation, provider generation, and a ready state reached after validated output has been saved locally. It shows elapsed time without fabricated percentages, blocks duplicate submission, preserves form data on failure, and offers a controlled retry with the same idempotency key.

A production smoke test on commit `819e08b09f2a27225102dbd09fb224a556a8aad5` completed one real GPT-5.6 ticket generation in 41 seconds without a timeout. The generated bilingual ticket rendered and switched language without another AI request; no prompt, output, credential, cookie, or access code was recorded. A real review was not executed in that smoke test.

For one authorized manual smoke test:

1. Start the app with valid server-only credentials.
2. Unlock the live simulation and use a Front-End profile with 6–12 months, 2 hours, TypeScript, Angular, REST APIs, and Git / GitHub.
3. Generate one ticket and confirm both `content.en` and `content.it` render by switching the global language without another network request.
4. Submit one concise solution, request one review, and repeat the language switch.
5. Record the two durations and successful Zod validation only; do not copy prompts, outputs, access codes, cookies, or API keys into logs or reports.

## API behavior

### `POST /api/tickets`

Accepts a strict bounded profile. No technology is selected by default. Predefined chips and normalized custom entries share one maximum of five technologies; empty values are ignored and case-insensitive duplicates are rejected. The client sends a UUID idempotency key, reuses it for a controlled retry, and the server briefly caches a completed result so a lost response does not trigger a second model call. The key is bound to a request fingerprint, so reusing it for a different profile is rejected. The endpoint returns one validated bilingual ticket. There is no ticket-language field and no silent demo fallback.

### `POST /api/reviews`

Accepts a session ID, submission revision, bilingual ticket, delivery type, approach, code or pseudocode, difficulties, and senior question. It returns one validated bilingual review. Client state plus a server-side revision-and-content reservation and short-lived result cache prevent accidental duplicate model calls, make a controlled retry idempotent, and avoid returning a stale cached review after submission content changes.

Both endpoints require a valid access session, same-origin request, and successful BotID check. They require JSON and reject oversized bodies while streaming at 20,000 bytes, apply per-instance rate limits, set `Cache-Control: no-store`, and return sanitized errors without provider details or stack traces. Generation remains synchronous: the SDK stops at 240 seconds, the browser at 270 seconds, and each Vercel route declares a 300-second maximum. This ordering ensures the server-side provider call ends before the browser abandons it.

## History and migration

New History data uses `juniorflow-history` version 2:

```json
{
  "version": 2,
  "entries": []
}
```

Entries store bilingual ticket and review content plus shared metadata, profile, status, submission revision, optional user submission, and timestamps. The version remains 2; the reader accepts valid pre-release v2 profiles that used the former combined limit of ten, while all new generations enforce the current total limit of five.

Version 1 records are monolingual and cannot be translated faithfully without another AI call. They are therefore isolated under a legacy backup key rather than copied into the wrong language. The UI explains this in the active language and lets the user remove the obsolete backup. Corrupt data is also isolated. Neither case crashes rendering or creates a hydration mismatch.

History is limited to the current browser and is not synchronized across devices. Clearing browser storage removes saved sessions.

## Security and privacy

- `OPENAI_API_KEY`, `DEMO_ACCESS_CODE`, and `APP_SESSION_SECRET` remain server-only.
- No `NEXT_PUBLIC_OPENAI_API_KEY` exists.
- Access-code comparison uses fixed-length HMAC digests and constant-time comparison.
- The signed access cookie is HttpOnly, same-origin scoped, expiring, and contains no access code.
- Protected mutations enforce same-origin checks, BotID, request-size limits, validation, and rate limiting.
- OpenAI calls use aligned bounded timeouts, no SDK retries, bounded output, and `store: false`.
- Server logs contain only a correlation ID, operation, phase, duration, sanitized provider code/status, and provider request ID when available; prompts, submissions, cookies, access codes, and model output are never logged.
- Provider errors and stack traces are mapped to safe public codes.
- Generated content is rendered as React text; no model HTML is passed to `dangerouslySetInnerHTML`.
- The static demo does not call AI routes.
- Git ignores `.env.local`. The public `.env.example` lists variable names with empty values.
- Real profile, ticket, and submission content is sent to OpenAI only when the user explicitly requests a live result.

Do not submit secrets, proprietary source code, personal data, or confidential company information.

## Deploying to Vercel

1. Import the Git repository into Vercel.
2. Keep the detected Next.js settings.
3. Configure `OPENAI_API_KEY`, `DEMO_ACCESS_CODE`, and `APP_SESSION_SECRET` as server environment variables.
4. Deploy the `main` branch.
5. Verify that the deployment commit matches `origin/main`.
6. Smoke-test both languages, the public demo, one protected live ticket and review, History, metadata, and icon routes.

For public deployments, consider adding rate limits at the firewall for `POST /api/access/unlock`, `POST /api/tickets` and `POST /api/reviews`.

## Demo mode

`/demo` is visibly labeled as a static sample. Its bilingual ticket, prefilled solution, and review are local fixtures. It requires no access code, makes no OpenAI request, and provides a direct path to the protected live simulation afterward.

## Limitations

- AI feedback can be incomplete or incorrect and does not replace a human mentor or production review.
- Submitted code is analyzed as text; it is not executed, compiled, or tested.
- History can be lost when browser storage is cleared and cannot be shared across devices.
- Rate limits, pending reservations, and short-lived idempotency caches are in memory per server instance; stronger cross-instance enforcement requires a distributed store.
- Live generation requires GPT-5.6 access, API credit, and the temporary access code.
- English and Italian are the only supported global languages in this release.

## Future development

Potential post-release work includes distributed rate limiting and idempotency, privacy-preserving exports, educator-authored rubrics, progress analytics, and an isolated code-execution sandbox. These are intentionally outside this MVP.

## OpenAI Build Week 2026

JuniorFlow AI participates in the **Education** category of OpenAI Build Week 2026. This release prioritizes a complete, secure, explainable learning loop over feature breadth.

## License

Released under the [MIT License](LICENSE).

## Live simulation access

Public pages, the guide, the static demo and browser-local History require no code. To use live generation with a private access code, follow these steps.

1. Choose **Unlock AI demo** / **Sblocca demo AI** in the header.
2. Enter the temporary code shared privately by the project owner.
3. Generate one ticket and request a senior review during the eight-hour session.
4. Use **Lock AI demo** / **Blocca demo AI** when finished.
