# CareerLift Progress Log

## 2026-12-22 — Scaffold (branch: `chore/setup`)

### Decisions approved by owner

- **Hosting pivoted to Vercel** (replacing Cloudflare Workers / OpenNext / wrangler / WSL2). Stay in the current folder on Windows. `pnpm preview` is `next build && next start`.
- `engines.node` set to `"26.x"` in `package.json`. `.gitattributes` sets `* text=auto eol=lf`.
- Single shared Prisma client in `src/server/data/db.ts` (replacing per-request client). Ask before adding `@vercel/functions` 4.0.7 prior to first deploy.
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
- Extra packages approved: `@tailwindcss/postcss@4.3.5`, `postcss@8.5.35`, `lucide-react@1.95.0`, `@types/node@26.6.12`, `@types/react@19.3.4`, `@types/react-dom@19.3.0`, `pg@8.23.1`, `@types/pg@8.23.1`, `dotenv@18.0.10`, `@secretlint/secretlint-rule-preset-recommend@13.1.0`, `@prisma/client-runtime-utils@7.10.1`.
- Active PRD file in `docs/`: `docs/CareerLift-PRD-v0.10.md` (`docs/PRD.md` does not exist under that name).

### Built

- **Piece A (Project setup):** Git repo on `chore/setup`; exact versions from `AGENTS.md` 2.1 + approved extra packages installed; Cloudflare packages (`@opennextjs/cloudflare`, `wrangler`) and files (`open-next.config.ts`, `wrangler.jsonc`) removed; `.gitattributes` added; `next.config.ts` simplified for Vercel; `pnpm preview` set to `next build && next start`; Playwright Chromium installed; all scripts in `AGENTS.md` 2.2 and folder structure in 2.3 created; `.env.example` created and `.env` confirmed ignored by Git.
- **Piece C (Design base):** Strict black-and-white design tokens in `src/app/globals.css`, shared `Button`/`ButtonLink`, `TextInput` (Lucide `AlertCircle` icon + text errors), `Container`, and unit tests (`tests/unit/design-base.test.ts`).
- **Piece B (Database — code complete, live DB pending Docker):** Created local `.env` (gitignored and secretlint-ignored), `docker-compose.yml` (`pgvector/pgvector:0.8.7-pg17`), `prisma.config.ts`, `prisma/schema.prisma` (no tables yet), `src/server/data/db.ts` (single shared Prisma client via `@prisma/adapter-pg`), `src/app/api/health/route.ts` (`{ status: "ok" }` / `{ status: "not ok" }`, never leaks details), and `tests/unit/health.test.ts`. `pnpm db:generate` succeeded to `src/generated/prisma`.
- **Piece D (Marketing pages):** Built `src/components/marketing-header.tsx` (text logo, links to Home/Pricing/Testimonials/About/FAQ, `Log in` → `/sign-in`, `Get Started` → `/sign-up`, keyboard-accessible mobile menu with Escape close), `src/app/(marketing)/layout.tsx`, `page.tsx` (single-screen `100svh`/`100vh` hero only), `pricing/page.tsx`, `testimonials/page.tsx` (clearly marked placeholder), `about/page.tsx`, `faq/page.tsx`, and Playwright + axe accessibility tests (`tests/e2e/marketing.spec.ts`). Removed temporary `src/app/page.tsx`.

### Placeholders

- `src/app/(marketing)/testimonials/page.tsx` shows a clearly marked placeholder box (no fake quotes or names).

### Not connected yet

- Real login / Better Auth / Brevo email
- AI calls (Gemini / DeepSeek)
- CV file/photo/voice capture
- Payments (Later in PRD)
- Database tables (none approved yet)
- Live PostgreSQL container (`docker` is not installed yet on Windows)
- Vercel deployment (not requested yet)
