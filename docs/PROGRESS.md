# CareerLift Progress Log

## 2026-12-22 — Scaffold (branch: `chore/setup`)

### Decisions approved by owner (Step 1)

- No forgot/reset password pages (emailed-code login only, PRD 3.2 F1).
- Auth routes: `/sign-in` (`"Log in"`) and `/sign-up` (`"Get Started"` button routes to `/sign-up`).
- No database tables yet; connect Prisma to PostgreSQL and prove `/api/health` first.
- Pricing page: `"Version 1 is free while we test"` + `"Coming later"` note (no price/date/checkout).
- Testimonials page: clearly marked placeholder only (no invented quotes/names).
- About & FAQ: PRD-only facts.
- Logo: `"CareerLift"` as text.
- Hero: `"Fix your CV and write cover letters for real jobs."`, approved supporting sentence, `"Get Started"` button → `/sign-up`.
- Dashboard URL: `/home`; sidebar uses PRD 3.4 names with unbuilt pages disabled and labelled `"Coming soon"`.
- Icons: `lucide-react`.
- Extra packages approved: `@tailwindcss/postcss@4.3.5`, `postcss@8.5.35`, `lucide-react@1.95.0`, `@types/node@26.6.12`, `@types/react@19.3.4`, `@types/react-dom@19.3.0`, `pg@8.23.1`, `@types/pg@8.23.1`, `dotenv@18.0.10`, `@secretlint/secretlint-rule-preset-recommend@13.1.0`.
- Environment: Windows (`C:\Users\840G7\Desktop\careerlift`), Node `26.13.0`, pnpm `12.23.0`, Git branch `chore/setup`.
- PRD file: `docs/CareerLift-PRD-v0.9.md`.

### Built

- **Piece A (Project setup):** Git repo initialized on `chore/setup`; all exact versions from `AGENTS.md` 2.1 + approved extra packages installed and approved (`pnpm approve-builds --all -y`); Playwright Chromium installed; all scripts in `AGENTS.md` 2.2 created; folder structure in `AGENTS.md` 2.3 created; `.env.example` created and `.env` confirmed ignored by Git; `next.config.ts`, `open-next.config.ts`, `wrangler.jsonc`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `.prettierrc`, `.prettierignore`, `.secretlintrc.json`, `.secretlintignore`, starter `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, and smoke tests added.
- **Piece C (Design base):** Strict black-and-white design tokens in `src/app/globals.css` (plus Tailwind v4 `@theme inline`, `.screen-height` using `100vh` fallback + `100svh`, and `.focus-ring`), shared `Button`/`ButtonLink`, `TextInput` (with Lucide `AlertCircle` icon + text errors), `Container`, and unit tests (`tests/unit/design-base.test.ts`). Piece B skipped temporarily until Docker Desktop / WSL2 is installed on Windows.

### Checks & lessons (Piece A)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (1/1), `pnpm build` (Next.js 16.5.3 Turbopack), `pnpm secrets` (0 secrets), and `pnpm test:e2e` (1/1, run with loopback access outside sandbox) all passed.
- **Gotcha 1:** Next.js 16.5.3 transpiles `next.config.ts` to CommonJS, so top-level `await` fails. Fixed by exporting `async function loadNextConfig(phase)` and calling `await initOpenNextCloudflareForDev()` only during `PHASE_DEVELOPMENT_SERVER`.
- **Gotcha 2:** `pnpm format` initially reformatted markdown whitespace in `docs/CareerLift-PRD-v0.9.md`, `docs/audit/`, and `.agents/skills/`. Added `.prettierignore` to protect them on all future runs.
- **Blocker for `pnpm preview`:** `opennextjs-cloudflare build` fails on Windows with `EPERM: operation not permitted, symlink` even outside the sandbox. Requires either enabling Windows Developer Mode (Settings → System → For developers) or running in WSL2.
- **Blocker for Piece B:** `docker` is not installed / not on `PATH` on this Windows shell.

### Placeholders

- `src/app/page.tsx` is a temporary starter page (replaced in Piece D).

### Not connected yet

- Real login / Better Auth / Brevo email
- AI calls (Gemini / DeepSeek)
- CV file/photo/voice capture
- Payments (Later in PRD)
- Database & `/api/health` (Piece B)
- Database tables (none approved yet)
