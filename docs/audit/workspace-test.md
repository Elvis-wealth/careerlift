# Workspace Test: What This Project Is and What Was Missing

**Date:** 2026-12-22 (updated 2026-12-24)
**Question:** *What is this project, and what is missing before you can build it?*

---

## 1. What this project is

**CareerLift** (owned by Elvis Okolo) is an installable web app / PWA that coaches Nigerian graduates on job applications, targeting a **31 March 2027** launch built by one person.

From `docs/CareerLift-PRD-v0.10.md` and `AGENTS.md`, version 1 covers:

- **7 Must-have features (F1–F7):**
  - **F1:** Email-code account & consent (18+), deletion of CV, letter, or account
  - **F2:** Add a CV via PDF, Word (`.docx`), or paste (read on device)
  - **F3:** Scan printed CV photos with OCR (photos shrunk on phone, never stored)
  - **F4:** Guided Form with typed or spoken answers (voice recordings never stored)
  - **F5:** Line-by-line AI CV Review with reasons and user confirmation
  - **F6:** Cover letter matched to a specific job advert (with source links and `"Not in your CV"` checks)
  - **F7:** Download CV or cover letter as PDF and Word
- **2 Should-haves (F8–F9):** Installable PWA with offline Home, and scam-advert warnings.
- **3 Later (F10–F12):** Tailor a CV to an advert, paid plan, and interview practice.
- **13 screens** and a chosen stack of Next.js 16.5.3, React 19.3.1, TypeScript 6.0.3 strict, Prisma 7.10.1 + PostgreSQL 17, **Vercel** (originally Cloudflare Workers), Better Auth + Nodemailer/Brevo, Gemini 3.1 Flash-Lite, and DeepSeek V4 Pro (`deepseek-flash` for the 50-CV test).

At the time the question was first asked, the repository contained only planning and rule files (`AGENTS.md`, `docs/CareerLift-PRD-v0.9.md`, `docs/audit/CareerLift-PRD-AGENTS-Audit.md`, and 4 skill files under `.agents/skills/`: `login`, `user-data`, `cv-capture`, `ai-answers`), plus an empty `screenshots/` folder. No application code existed yet.

---

## 2. What was missing before building

### A. Missing or mismatched context files (from `AGENTS.md` 1.2 & PRD 4.3)
- `docs/PRD.md` did not exist under that name — the PRD was stored as `docs/CareerLift-PRD-v0.9.md` (later updated to `docs/CareerLift-PRD-v0.10.md`).
- `docs/PROGRESS.md` did not exist yet (created in Task 1).
- **6 `[LINK NEEDED]` files listed in PRD 4.3:**
  1. `docs/brand.md` — logo, colours, type, and voice
  2. `docs/designs.md` — layouts for the 13 screens
  3. `docs/interviews.md` — findings from the 10 graduate interviews
  4. `docs/technical-notes.md` — setup, accounts, and services
  5. `docs/test-set.md` — 50 test CVs, 20 Guided Form answer sets, 25 CV photos, 20 voice clips, 20 adverts, 50 labelled routing requests, and 10 distress messages
  6. `docs/privacy-notice.md` — text shown on the Consent screen

### B. Hard build gates & open questions (PRD 5.3)
- **Q2 (due 17 Jan 2027):** 10 graduate interviews must be completed — **blocks building F3 to F7**.
- **Q4 (due 31 Jan 2027):** NDPC registration, DPO, privacy impact assessment, and age-check method — **blocks age/consent wording in F1** (login can still be built).
- **Q10 (due 17 Jan 2027):** When the 6 missing context files will be written — **blocks any task needing a missing file**.
- **Q4, Q5, and Q14** block processing any real CV and launch (data protection legal basis, cross-border transfers, and DeepSeek host/training terms). Fictional CVs must be used until those are decided.
- **2 pending PRD additions** noted in `docs/audit/CareerLift-PRD-AGENTS-Audit.md`: a lockout message for the Sign In screen, and a login request limit per IP address.

### C. Project setup & environment (Task 1)
- No Git repository or `chore/setup` branch existed yet.
- No project scaffold existed yet (`package.json`, pinned dependencies, scripts from `AGENTS.md` 2.2, `src/`, `prisma/`, `tests/`, `.env.example`, or Docker PostgreSQL setup).
- **Docker Desktop** was not installed on Windows (still needed to run `pnpm db:up` for local PostgreSQL testing).
- Note: The original `AGENTS.md` required WSL2 for Cloudflare OpenNext; after switching hosting to **Vercel**, development stays in the current Windows folder.
