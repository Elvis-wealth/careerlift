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
- **Piece D (Marketing pages):** Built `src/components/marketing-header.tsx` (text logo, links to Pricing/About/Testimonials, single `Get Started` button → `/sign-up`, keyboard-accessible mobile menu), `src/components/marketing-footer.tsx` (`Privacy Policy` and `Terms of Service` mild-hover buttons), conditional views on `/` with dynamic `<title>` (`src/app/(marketing)/sections.tsx`, `src/components/marketing-view.tsx`, `src/components/marketing-title.tsx`, `src/lib/marketing.ts`), `public/llms.txt`, `src/app/icon.svg`, `public/icon.svg`, `src/app/opengraph-image.tsx`, responsive compact letter-spacing token, and Playwright + axe tests.
- **Piece E (Login & sign-up pages — visual only):** Built `src/lib/email-check.ts`, `src/components/auth-card.tsx` (empty/malformed email validation with Lucide `AlertCircle` icon + text, `"Login is not connected yet."` on valid submit, zero network calls or storage writes, no age/consent wording), `src/app/sign-in/page.tsx`, `src/app/sign-up/page.tsx`, unit tests (`tests/unit/email-check.test.ts`), and Playwright + axe tests (`tests/e2e/auth-pages.spec.ts`).
- **Auth database schema (branch: `auth`):** Updated `prisma/schema.prisma` (PostgreSQL) with approved tables for auth (`User`, `Session`, `Account`, `Verification`, `RateLimit`) and atomic per-email lockout (`EmailLockout`). Created unapplied migration `prisma/migrations/20261224230607_init_auth/migration.sql` (owner runs `pnpm db:apply`).
- **Custom auth (branch: `auth`):** Removed `better-auth` per owner request and implemented custom emailed-code auth (`node:crypto`, Prisma, Nodemailer/Brevo, Zod server validation, HMAC-SHA256 OTP & IP hashing, SHA-256 session tokens, atomic DB rate limits & lockout, 60s server resend cooldown, Origin/CSRF check, security headers, non-blocking Welcome email).
- **Piece F (Dashboard layout — `/home`, branch: `dashboard`):** Built `src/app/home/layout.tsx` (server-side session gate via `getServerSession()` redirecting unauthenticated visitors to `/auth`), `src/app/home/page.tsx`, `src/components/dashboard-sidebar.tsx` (`Home` active, 8 `"Coming soon"` disabled items, server-side **`Log out`** button calling `POST /api/auth/sign-out` + clearing local/session storage, keyboard-accessible phone menu), `src/components/chat-input.tsx` (local-only, shows `"Chat is not connected yet."`), `src/server/auth/session.ts`, `tests/unit/session.test.ts`, and `tests/e2e/dashboard.spec.ts`. Wired OTP verify success in `src/components/auth-code-step.tsx` to redirect to `/home`.
- **Chat route wired to Gemini SDK (branch: `dashboard`):** Added versioned `src/prompts/system.ts` (`SYSTEM_PROMPT_VERSION = "1.0.0"`, PRD 3.3 Rules 1–11, `wrapUserMessage()`), `src/server/ai/distress.ts` (Rule 11 fixed distress phrase check before any AI call), `src/server/ai/chat.ts` (`runChatTurn()`), authenticated `POST /api/chat` (`src/app/api/chat/route.ts` with Origin check, `getServerSession()`, `checkIpRateLimit()`, Zod validation, and safe `502` error), `tests/unit/chat.test.ts`, and wired `src/components/dashboard-workspace.tsx` + `src/components/chat-input.tsx` to `POST /api/chat` with live conversation thread, loading state, and `AlertTriangle` error banner.
- **Streaming + structured AI formatting (branch: `dashboard`):** Bumped `SYSTEM_PROMPT_VERSION` to `"1.1.0"` with strict no-asterisk, no-em-dash, no-fluff paragraph format rules (title, heading, body, emphasis prefix, numbered and bullet lists). Added `sanitizeAiOutput()` and `parseMessageBlocks()` in `src/lib/format-ai-text.ts`, `FormattedMessage` in `src/components/formatted-message.tsx`, `generateGeminiStream()` in `src/server/ai/gemini.ts`, `streamChatTurn()` in `src/server/ai/chat.ts`, streamed `text/plain` response from `POST /api/chat`, and live `ReadableStream` rendering in `src/components/dashboard-workspace.tsx`.
- **Owner-approved shared system prompt (branch: `dashboard`):** Replaced `src/prompts/system.ts` with the owner's exact wording (`SYSTEM_PROMPT_VERSION = "1.0.0"`, dated 26 December 2026: Nigerian recruiter persona, truth, coaching, clean plain text with no asterisks/em dashes/Markdown/hash signs, model identity protection, `<cv>`/`<advert>`/`<answers>` safety, `careNeeded`). Added `src/prompts/wrap-input.ts` (`wrapLabeledBlock`, `wrapCoachingInput`, `buildCoachingSystemPrompt`), `careNeeded` + `normalizeCoachingAnswer()` in `src/server/ai/chat.ts` (AI-only sanitization, `originalLine` preserved verbatim), and expanded fake-answer unit tests in `tests/unit/chat.test.ts`.
- **DeepSeek SDK & chat route (branch: `dashboard`):** Added `DEEPSEEK_DEFAULT_MODEL`, `DEEPSEEK_DEFAULT_BASE_URL`, `DEEPSEEK_TEMPERATURE` (`0.3`) in `src/server/ai/config.ts`, `src/server/ai/deepseek.ts` (using already-installed `openai@7.80.0`, thinking mode always disabled, abort timeout, streaming + non-streaming), shared `handleChatPost()` in `src/server/ai/chat-route.ts`, `POST /api/chat/deepseek` in `src/app/api/chat/deepseek/route.ts`, `runDeepSeekChatTurn()` + `streamDeepSeekChatTurn()` in `src/server/ai/chat.ts`, `Gemini` / `DeepSeek` model toggle in `src/components/dashboard-workspace.tsx`, and fake-client unit tests in `tests/unit/deepseek-prep.test.ts`.
- **Automatic AI routing (branch: `dashboard`):** Added `COMPLEX_MESSAGE_MIN_CHARS = 350` in `src/server/ai/config.ts`, `classifyChatComplexity()` and `selectModelForChat()` in `src/server/ai/router.ts`, and `streamRoutedChatTurn()` in `src/server/ai/chat.ts` (distress check first → complex questions to DeepSeek with automatic Gemini fallback → easy questions to Gemini). Wired `POST /api/chat` to `streamRoutedChatTurn()`, removed the manual model toggle from `src/components/dashboard-workspace.tsx` so no model name is ever printed in the UI, and added fake-client tests in `tests/unit/router.test.ts`.
- **Gemini AI classifier (branch: `dashboard`):** Added `GEMINI_CLASSIFIER_MODEL=gemini-3.1-flash-lite` to `.env` and `.env.example`, `GEMINI_CLASSIFIER_DEFAULT_MODEL` + `CLASSIFIER_TIMEOUT_MS = 5_000` in `src/server/ai/config.ts`, `src/prompts/classifier.ts` (`CLASSIFIER_PROMPT_VERSION = "1.0.0"`), `src/server/ai/classifier.ts` (`classifyMessageWithGemini()` at temperature `0` with automatic fallback to deterministic code rules on invalid JSON/timeout/error), optional `model`/`temperature` overrides on `generateGeminiText()`, `selectModelForChatAsync()` in `src/server/ai/router.ts`, and fake-client unit tests in `tests/unit/classifier.test.ts`.
- **Flutterwave test payment Piece A (branch: `payment`):** Owner-approved one-time F11 exception (no database migration yet, no webhook yet, no paid plan, no links anywhere). Added `src/server/payments/flutterwave-test.ts` (enforces `PAYMENTS_TEST_MODE=true` and `FLWSECK_TEST` prefix, native `fetch`, hardcoded ₦2,000 NGN + made-up email, HMAC-signed `httpOnly` `tx_ref` cookie, strict server-side verify), `POST /api/test-payment/start`, `/test-payment` page (works for both logged-in and non-logged-in visitors), `src/components/test-payment-button.tsx`, and fake-fetch unit tests in `tests/unit/flutterwave-test.test.ts`.
- **Flutterwave Piece B webhook, `Payment` migration & UI links (branch: `payment`):** Added `Payment` model to `prisma/schema.prisma` (`userId` nullable for guest + logged-in payments), unapplied migration `prisma/migrations/20261226192700_add_payment/migration.sql` (owner applies via `pnpm db:apply`), idempotent `createPendingPayment()` / `recordVerifiedPayment()` + constant-time `verifyWebhookHash()` in `src/server/payments/record-payment.ts`, `POST /api/webhooks/flutterwave`, `Upgrade plan` buttons on Pricing view (`src/app/(marketing)/sections.tsx`) and dashboard sidebar (`src/components/dashboard-sidebar.tsx`), and unit tests in `tests/unit/flutterwave-webhook.test.ts`.
- **Payment plans & standard `PaymentLog` audit table (branch: `payment`):** Added server-authoritative plans (`Starter` ₦2,000, `Pro` ₦5,000, `Graduate Pass` ₦15,000 — test mode only) in `src/lib/payment-plans.ts`, added `Payment.planId` + `PaymentLog` model to `prisma/schema.prisma` and unapplied migration `prisma/migrations/20261226201500_add_payment_plans_and_logs/migration.sql`, updated `signTxRefCookie` / `verifyTxRefCookieData` to sign `txRef:planId`, updated checkout/verify/webhook routes to log lifecycle events (`checkout_started`, `return_verified`, `return_unverified`, `webhook_received`, `webhook_verified`, `webhook_duplicate`, `webhook_rejected`), upgraded `/test-payment` UI to a 3-plan selector + receipt view, and expanded unit tests.
- **Chat persistence & history (branch: `payment`):** Added `Chat` and `ChatMessage` models (`onDelete: Cascade`, no model name or distress flag stored) to `prisma/schema.prisma` and unapplied migration `prisma/migrations/20261229014200_add_chat_history/migration.sql`. Added owner-scoped data layer in `src/server/data/chats.ts`, authenticated `GET /api/chats`, `GET /api/chats/[id]`, and `DELETE /api/chats/[id]` (`404` for other users' chats), persisted streaming in `POST /api/chat` (Rule 11 distress messages save nothing), live sidebar chat history + delete button, `?chat=<id>` reloading in `DashboardWorkspace`, and fake-Prisma unit tests in `tests/unit/chats.test.ts`.
- **Smallest currency units (branch: `payment`):** Added `toSmallestUnit()` and `fromSmallestUnit()` (`NGN` → kobo, `USD` → cents) in `src/lib/payment-plans.ts`. Changed `PaymentPlan.amountMinor` to kobo (`200_000`, `500_000`, `1_500_000`), stored smallest units in `payment.amount` and `paymentLog.amount`, and converted only at the Flutterwave API boundary (major units in/out). No schema migration needed since `amount` is already `Int`.

### Placeholders

- `src/app/(marketing)/testimonials/page.tsx` shows a clearly marked placeholder box (no fake quotes or names).

### Not connected yet

- Real login / Better Auth / SMTP email
- AI calls (Gemini / DeepSeek)
- CV file/photo/voice capture
- Payments (Later in PRD)
- Database tables (none approved yet)
- Live PostgreSQL container (`docker` is not installed yet on Windows)
- Vercel deployment (not requested yet)

## 2026-12-23 — Marketing sections (branch: `chore/setup`)

### Decisions approved by owner

- Pricing, testimonials and about are not pages and have no URLs. They are **views** rendered conditionally on the home page, one at a time, in place of the hero.
- Clicking a nav button swaps the view through client-side state; the URL never changes and stays `/`.
- Defaults: pricing and about enabled; testimonials disabled (no real quotes yet), so no Testimonials button renders.
- Initial state is hero-only; the CareerLift logo resets the view back to the hero.
- The old "home fits one screen" test was removed (the hero was the only content; views now swap in).
- Hero copy summarized: headline `"Fix your CV and cover letters for real jobs."`, description now reuses `SITE_DESCRIPTION`.
- Hero headline uses a fluid `clamp()` font size (`clamp(1.875rem, 2vw + 1rem, 3.5rem)`), and the header + hero share a `.page-shell` (200px side space on large screens, capped at 1400px).
- FAQ page removed: it was unreachable (no nav link pointed to `/faq`), so it was removed instead of linked.
- Auth is a dedicated **page** at `/auth`. Sign-up and login are conditional **views** on that page (toggled via the card's "Log in" / "Create an account" links). No "Log in" button in the header: "Get Started" links to `/auth` (sign-up view).

### Built

- **Piece E (Marketing views):** New `src/lib/marketing.ts` (section ids/labels/enabled flags), `src/components/marketing-view.tsx` (`MarketingViewProvider` + `useMarketingView` context), `src/app/(marketing)/sections.tsx` (`MarketingSection({ id })` renders the matching view or `null` when disabled), home page and header consume the context, header nav links became buttons that set the active view. Deleted the `pricing/`, `about/` and `testimonials/` page folders. Updated `tests/e2e/marketing.spec.ts`.
- **Piece F (Dynamic title):** New `src/lib/site.ts` (`SITE_NAME`, `SITE_DESCRIPTION`, `HOME_TITLE`, `pageTitle`), `src/components/marketing-title.tsx` (sets `document.title` from the active view). Root `layout.tsx` now imports the site constants, and the home page renders `MarketingTitle` so the `<title>` follows the view: hero → `HOME_TITLE`, views → `"Pricing | CareerLift"` etc.
- **Piece G (Hero):** Summarized the hero headline and description (description now `SITE_DESCRIPTION`), added a fluid `.hero-title` (`clamp`) and a shared `.page-shell` (200px side space on large screens, capped at 1400px) applied to the header and hero. Updated the OpenGraph image text and the e2e heading selectors.
- **Piece H (Micro-interactions + hero alignment):** Buttons invert on hover and show a ring border on press; nav links underline on hover and dim on press; the header menu toggle inverts and rings on press. Header vertical padding tightened to 16px (`py-4`). Hero is now top-aligned (`mt-16`) and left-aligned with the logo instead of vertically/horizontally centred.
- **Piece I (Remove FAQ):** Deleted `src/app/(marketing)/faq/`, removed the FAQ entry from `public/llms.txt`, and dropped the `/faq` assertion from `tests/unit/seo.test.ts`.
- **Cleanup:** Removed the unused `Container` component (`src/components/container.tsx`) after the marketing pages moved to `.page-shell`/full-width sections.
- **Piece J (Auth views):** Added `authViews` (`sign-up`, `sign-in`) to `marketing.ts` and renamed `allMarketingViews` → `allViews`; refactored `auth-card.tsx` into `AuthView({ id })` (no own header, alternate link now a view switch); wired `Get Started` (header + hero) to open the sign-up view; deleted the `sign-up/` and `sign-in/` pages. Rewrote the e2e test as `tests/e2e/auth-views.spec.ts`.
- **Piece K (Auth page):** Reverted auth out of the marketing view system; added `src/app/auth/page.tsx` + `src/components/auth-flow.tsx` (a dedicated page with sign-up/login as toggled views); refactored `auth-card.tsx` into a presentational `AuthCard({ mode, onSwitch })`; "Get Started" (header + hero) now links to `/auth`. Rewrote the e2e test as `tests/e2e/auth-page.spec.ts`.

### Lessons

- Sharing "which view is active" between the header and the page needs a client context provider wrapped around both in the marketing layout.
- Each view keeps a single `h1` so axe's "page-has-heading-one" rule passes when it replaces the hero.
