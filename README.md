# CareerLift

**CareerLift** is an installable web app (PWA) being built to coach Nigerian graduates (18+) on job applications — helping them fix an existing CV, build one from nothing, and write a cover letter matched to a specific job advert.

- **Owner:** Elvis Okolo
- **Target launch:** 31 March 2027
- **Current status:** Early scaffold preview (`chore/setup`). Login, AI coaching, CV capture, and payments are **not connected yet**.

---

## The problem

A graduate applying for a first job has to prove their value on paper, often without formal work experience to list. Today, many applicants copy a friend's CV, pay a business centre or CV writer, or paste text into a general AI chatbot.

Two things go wrong with that:

1. **Real experience gets overlooked.** NYSC, SIWES (student industrial training), and project work are often left out or reduced to a single job title.
2. **General chatbots can invent claims.** Unchecked AI tools can add skills, numbers, or responsibilities the applicant never had — risking the job if an employer asks about them.

_(Note: These beliefs are treated as assumptions in the PRD and are scheduled to be tested through 10 graduate interviews before the core AI features are built.)_

---

## Why CareerLift might be the solution

CareerLift is designed around **honesty, user control, and real-world graduate constraints**:

- **Grounded in real experience.** Every AI suggestion explains _why_ in one sentence and waits for the user to **Accept, Edit, or Reject** it. Any number, date, employer, or qualification missing from the user's CV or answers is flagged **"Not in your CV"** and cannot be accepted until confirmed or removed.
- **Built for the inputs graduates actually have.** Version 1 is planned to accept PDFs, Word (`.docx`) files, pasted text, photos of a printed CV (OCR), and a Guided Form with typed or spoken answers.
- **Job-specific cover letters.** Letters are matched to one pasted job advert (200–350 words), and tapping a sentence about the user shows the CV line or answer behind it.
- **Privacy-conscious by design.** PDF and Word files are planned to be read on the user's device, and CV photos and voice recordings are never stored.
- **Built for phones and low data.** Mobile-first responsive web app with offline support planned as a PWA.

### What version 1 will not do

- Invent experience, grades, skills, dates, employers, or numbers
- Submit applications to employers on the user's behalf
- List or recommend job vacancies
- Write generic cover letters without a job advert
- Charge payments in version 1 (free while testing)

---

## Planned tech stack

- **Frontend / API:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4
- **Hosting:** Vercel
- **Database:** PostgreSQL 17 with Prisma 7 (`@prisma/adapter-pg`), Docker locally
- **Auth & Email (planned):** Better Auth with 6-digit emailed codes via Nodemailer / Brevo
- **AI (planned):** Gemini 3.1 Flash-Lite and DeepSeek V4 Pro (routed server-side with fallback)
- **Testing & Quality:** Vitest, Playwright, `@axe-core/playwright`, Lighthouse, ESLint (with SonarJS), Prettier, secretlint

---

## Local setup

```powershell
pnpm install
pnpm exec playwright install chromium
copy .env.example .env
pnpm dev
```

Open `http://localhost:3000`.

### Common commands

| Command            | Purpose                                                                              |
| ------------------ | ------------------------------------------------------------------------------------ |
| `pnpm dev`         | Run the local dev server                                                             |
| `pnpm preview`     | Build and run the production server locally (`next build && next start`)             |
| `pnpm check`       | Run format check, lint, typecheck, unit tests, build, secret scan, and browser tests |
| `pnpm db:up`       | Start local PostgreSQL 17 in Docker (requires Docker Desktop)                        |
| `pnpm db:generate` | Generate Prisma client into `src/generated/`                                         |

---

## Project docs

- `docs/CareerLift-PRD-v0.10.md` — Product Requirements Document
- `docs/PROGRESS.md` — Build progress and decisions log
- `AGENTS.md` — Working rules and coding conventions
