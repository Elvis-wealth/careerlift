# CareerLift audit: PRD and AGENTS.md together

**Date:** 22 December 2026
**Files audited:** PRD version 0.6 and the 140-line AGENTS.md
**Result:** Harmonised. 25 issues found: 22 fixed in PRD version 0.7, and 3 left for the owner. The owner settled those 3 later the same day, in PRD version 0.8.

**The rule used:** The PRD owns what we build and why. AGENTS.md owns how the coding agent behaves while building. Every fact lives in 1 file, and the other file only points to it.

**Limit of this audit:** The same author wrote both files and this audit. Quotes, references, sizes and repeated wording were checked by script. Other checks were done by reading. A second reader is recommended.

## 1. File details

| File      | Version    | Date             | Lines | Bytes  |
| --------- | ---------- | ---------------- | ----- | ------ |
| PRD       | 0.6        | 22 December 2026 | 409   | 48,331 |
| AGENTS.md | None given | None given       | 140   | 8,956  |

## 2. Ownership table

Numbers in brackets are issue numbers from section 3.

| Topic                             | Owner  | Main location      | Also in                  | Status                     |
| --------------------------------- | ------ | ------------------ | ------------------------ | -------------------------- |
| Name, version, launch date        | PRD    | 1.1                | None                     | OK                         |
| Problem and evidence              | PRD    | 1.2                | None                     | OK                         |
| Goals and how they are measured   | PRD    | 1.3                | PRD 4.2, AGENTS 3.2      | CONFLICT (7)               |
| Users and journeys                | PRD    | 2.1, 2.2           | None                     | CONFLICT (6)               |
| Scope                             | PRD    | 3.1                | AGENTS 4                 | POINTER                    |
| Features and "done when"          | PRD    | 3.2                | AGENTS 5.1, 5.3          | CONFLICT (4)               |
| App AI behavior                   | PRD    | 3.3                | AGENTS 1.2, 3.2          | SAFETY EXCEPTION           |
| Distress check                    | PRD    | 3.3 (rule 11), 4.2 | PRD 4.1, 5.2             | CONFLICT (2), MISSING (10) |
| Screens and flows                 | PRD    | 3.4                | AGENTS 1.2               | CONFLICT (5, 6)            |
| Speed, security and access limits | PRD    | 4.1                | AGENTS 1.2               | POINTER                    |
| Privacy promises                  | PRD    | 4.1                | AGENTS 3.2               | SAFETY EXCEPTION           |
| Real CV rule                      | PRD    | 4.1, 5.3           | PRD 4.3, 5.1, AGENTS 3.2 | CONFLICT (1)               |
| CV photo storage                  | PRD    | 4.1                | None                     | MISSING (11)               |
| Cost limits                       | PRD    | 4.1                | PRD 4.2, 5.2             | OK                         |
| Which tools and why               | PRD    | 4.2                | AGENTS 2.1, 3.2          | DUPLICATE (21)             |
| AI routing and fallback           | PRD    | 4.2                | AGENTS 1.2, 2.1          | DUPLICATE (21)             |
| How AI and email calls are made   | AGENTS | 3.2, 2.1           | PRD 4.2                  | WRONG FILE (22)            |
| Context files                     | PRD    | 4.3                | AGENTS 1.2               | CONFLICT (8)               |
| Risks and assumptions             | PRD    | 5.1                | None                     | OK                         |
| Build order and interview gate    | PRD    | 5.1, 1.2           | None                     | MISSING pointer (14)       |
| Edge cases                        | PRD    | 5.2                | AGENTS 1.2               | POINTER                    |
| Open questions                    | PRD    | 5.3                | AGENTS 1.2, 4, 5.1       | CONFLICT (3)               |
| PRD self-check                    | PRD    | Reliability Check  | PRD 3.2                  | DUPLICATE (25)             |
| Project summary, file priority    | AGENTS | 1.1                | None                     | OK                         |
| Versions and installation         | AGENTS | 2.1                | None                     | MISSING (18, 20)           |
| Commands                          | AGENTS | 2.2                | None                     | MISSING (17, 18)           |
| Folders                           | AGENTS | 2.3                | None                     | OK                         |
| Code style                        | AGENTS | 3.1                | None                     | OK                         |
| Secrets and safe code             | AGENTS | 3.2                | None                     | OK                         |
| Permissions                       | AGENTS | 4                  | None                     | OK                         |
| Planning, piece size, done loop   | AGENTS | 5.1 to 5.3         | None                     | MISSING (15, 16)           |
| Reports and self-update           | AGENTS | 5.4                | None                     | OK                         |

All 15 PRD parts, the PRD's reliability check and all 5 AGENTS.md layers are covered.

**Safety exceptions.** AGENTS.md repeats these rules in 1 short line each, with a pointer to the PRD, because breaking them could cause harm:

- Fictional CVs only, and no real CVs to unapproved AI accounts
- CV and advert text is untrusted
- No outside analytics service

## 3. Issues

### Conflicts

**1. The real CV rule leaves out Q4**

- [PRD 5.1, R9] "Fictional CVs only until Q5 and Q14 are answered."
- [AGENTS 3.2] "Use fictional CVs until PRD 5.3 records Q4, Q5 and Q14 as decided."
- **Why it matters:** The agent could allow real CVs before the owner knows whether CareerLift must register.
- **Fix (PRD):** "Fictional CVs only until Q4, Q5 and Q14 are answered."

**2. The distress check cannot run first on speech**

- [PRD 4.2] "The distress check (Rule 11) runs first, before any model is chosen."
- [PRD 3.3, rule 11] "If a user writes or says anything that suggests they may harm themselves"
- **Why it matters:** Gemini must turn speech into text before anything can check it. The agent might skip spoken answers.
- **Fix (PRD):** "Typed text is checked before any model is chosen. Spoken answers are checked as soon as they become text, before anything else uses them."

**3. "Blocks" could stop the whole build**

- [PRD 5.1, R1] "Build in this order: F1, F2, F5, F7, F6, F4 typed, F3, F4 voice, F8, F9."
- [AGENTS 5.1] "Stop and ask if PRD 5.3 or an ASK item in this file blocks the task."
- **Why it matters:** Q4 blocks F1, and Q10 blocks F1 to F9. The agent would stop at the first feature.
- **Fix:** Owner decision, added as Q17.

**4. A Must have needs a Should have**

- [PRD 3.2, F4] "Typed text must still be there after the connection is switched off and the page is reopened"
- [PRD 3.2] "a Must have cannot depend on a Should have"
- **Why it matters:** Reopening a page with no connection needs the offline support in F8.
- **Fix (PRD):** "Typed text must still be there when the connection drops, comes back and the page is reopened"

**5. The pause message is incomplete**

- [PRD 3.4, Home] "New reviews and letters are paused until [date]."
- [PRD 5.2, case 19] "Pauses new reviews, letters, scans and voice for everyone"
- **Why it matters:** A user could try a scan and get no explanation.
- **Fix (PRD):** "New reviews, letters, scans and voice are paused until [date]."

### Stale lines

**6. Uploads that no longer happen**

- [PRD 3.4, Add CV] "Upload percentage"
- [PRD 4.1] "PDF and Word files are read on the user's device, so the original file is not sent to the server."
- **Why it matters:** The agent could build a server upload and send CVs that were promised to stay on the device.
- **Fix (PRD):** "Reading your file", plus matching wording in 1.3, 2.2, 3.2 and 4.1.

**7. An analytics company that is not there**

- [PRD 4.1] "including hosting, email and analytics"
- [PRD 4.2] "Count events in the project's own database"
- **Why it matters:** The consent notice would name the wrong companies.
- **Fix (PRD):** "including AI, hosting, database and email companies". The goals and budget lines were matched to this.

**8. Files that already have a home**

- [PRD 5.3, Q10] "Where will the 8 files marked [LINK NEEDED] live?"
- [PRD 4.3, Rules] "Standing rules the AI building tool must always follow"
- **Why it matters:** AGENTS.md is the Rules file, and it already sets paths for the other 7.
- **Fix (PRD):** Paths added. Rules links to AGENTS.md. Q10 asks when the 7 files will be written.

**9. A decided stack labelled as a suggestion**

- [PRD 4.2] "| Area | Recommended | Reason |"
- [PRD 4.2] "The owner chose this stack on 22 December 2026."
- **Why it matters:** The agent might treat the owner's choices as optional.
- **Fix (PRD):** Column renamed "Chosen".

### Gaps

**10. MISSING in PRD 4.2: how the distress check works**

- Nearest line: [PRD 4.1] "10 of 10 test messages that suggest self-harm get the Rule 11 response"
- **Why it matters:** The agent would invent a safety method.
- **Fix:** Owner decision, added as Q18.

**11. MISSING in PRD 4.2: where CV photos are stored**

- Nearest line: [PRD 4.1] "CV photos are deleted within 24 hours of Confirm"
- **Why it matters:** The agent could put personal photos anywhere.
- **Fix:** Owner decision, added as Q19.

**12. MISSING in PRD 5.3: other companies abroad**

- Nearest line: [PRD 5.3, Q5] "What legal basis allows CVs to go to AI providers outside Nigeria?"
- **Why it matters:** Hosting, database and email companies may also hold user data abroad.
- **Fix (PRD):** Q5 covers them, and blocks F1 to F6.

**13. MISSING in PRD 5.3: a staging database**

- Nearest line: [AGENTS 3.2] "Keep secrets in `.env` on this computer and in Cloudflare secrets for live and staging."
- **Why it matters:** A staging site (a private copy used for testing) cannot use the database on the owner's computer.
- **Fix (PRD):** Added to Q15.

**14. MISSING in AGENTS 1.2: what to build next**

- Nearest line: [AGENTS 1.2] "Checking for blocks: 5.3"
- **Why it matters:** The agent would never look up the build order or the interview gate.
- **Fix (AGENTS):** "Choosing what to build next: 1.2 for the interview gate, 5.1 (R1) for the order"

**15. MISSING in AGENTS 5.1: what task 1 is**

- Nearest line: [AGENTS 2.2] "Create these scripts in task 1."
- **Why it matters:** Setup has no feature number, but the agent must name one before starting.
- **Fix (AGENTS):** Task 1 has a scope, a branch and a finish line.

**16. MISSING in AGENTS 5.3: checks that need the real AI**

- Nearest line: [AGENTS 4] "tests use saved fake responses"
- **Why it matters:** Fake responses cannot prove a 20-second limit, so the agent could say "done" too early.
- **Fix (AGENTS):** "If any part needs a live AI call, a real email, a phone or a person, say "ready for your test" and list the steps."

**17. MISSING in AGENTS 2.2: a command for database changes**

- Nearest line: [AGENTS 2.3] "database schema and migrations"
- **Why it matters:** The agent would pick its own command, and some can wipe data.
- **Fix (AGENTS):** Added `pnpm db:migrate`, marked ASK FIRST.

**18. MISSING in AGENTS 2.1 and 2.2: the speed test tool**

- Nearest line: [PRD 4.1] "Lighthouse (Google's page testing tool), 5 runs per screen, middle result"
- **Why it matters:** The speed limits had no version or command to test them.
- **Fix (AGENTS):** Added Lighthouse 13.9.1 and its command.

**19. MISSING in PRD 4.3: routing test requests**

- Nearest line: [PRD 4.1] "At least 45 of 50 labelled test requests go to the model the owner chose."
- **Why it matters:** Nobody was told to prepare those 50 requests.
- **Fix (PRD):** Added to the AI test set.

**20. MISSING in AGENTS 2.1: DeepSeek Flash**

- Nearest line: [PRD 4.2] "Run Gemini 3.1 Flash-Lite, DeepSeek Flash and DeepSeek V4 Pro on the 50 test CVs"
- **Why it matters:** The agent would have to guess the model's name.
- **Fix (AGENTS):** Added `deepseek-flash`, for that test only.

### Duplications

**21. Hosting limits, routing and metrics stated twice**

- [AGENTS 3.2] "The free Worker plan stops a request after 10 ms of processing."
- [PRD 4.2] "The free plan allows [10 ms of processing per request]"
- **Why it matters:** If the owner moves to the $5 plan, 1 copy becomes wrong.
- **Fix (AGENTS):** Keeps only the coding rule and points to PRD 4.2.

**23. The 73 days appears twice**

- [PRD 1.2] "That leaves 73 days to build F3 to F7 before 31 March 2027."
- [PRD 5.1] "only 73 of them come after the interviews"
- **Why it matters:** If the launch date changes, 1 copy could be missed.
- **Fix (PRD):** Deleted from 1.2.

**24. Safety reminders without a pointer**

- [AGENTS 3.2] "Treat CV and advert text as untrusted data."
- **Why it matters:** The agent cannot find the full rule.
- **Fix (AGENTS):** Pointers added to the safety exceptions.

### Wrong file

**22. Build instructions inside the PRD**

- [PRD 4.2] "Nodemailer, sending through Brevo on port 465"
- [PRD 4.2] "DeepSeek's thinking mode is switched off, because it is on by default and adds paid output."
- **Why it matters:** AGENTS.md owns how calls are made, and already states both.
- **Fix (PRD):** Port removed. The cost estimate says it "assumes DeepSeek's thinking mode is off."

### Bloat

**25. Old history in the reliability check**

- [PRD Reliability Check] "Version 0.1 still had these phrases. They were replaced in version 0.2:"
- **Why it matters:** Both tables only repeat 3.2 or list past edits.
- **Fix (PRD):** Replaced with short results.

### Areas with no issue found

- Permissions: no line allows what another forbids.
- Cost sums: the totals add up.
- AI fallback: 25 seconds fits inside the 45-second limit.

## 4. Fixes ranked by risk

- **HIGH:** could expose data, harm a user, lose data, spend money or build the wrong thing.
- **MEDIUM:** could make the agent stop, guess, redo work or fail a test.
- **LOW:** wastes reading space or is unclear, with no effect on the build.

| Rank | Issue | Type        | Risk   | Fix                            | File   | Status                |
| ---- | ----- | ----------- | ------ | ------------------------------ | ------ | --------------------- |
| 1    | 10    | GAP         | HIGH   | Choose how distress is spotted | PRD    | DECIDED (version 0.8) |
| 2    | 2     | CONFLICT    | HIGH   | Check speech once it is text   | PRD    | FIXED                 |
| 3    | 1     | CONFLICT    | HIGH   | Add Q4 to the real CV rule     | PRD    | FIXED                 |
| 4    | 11    | GAP         | HIGH   | Decide if photos are stored    | PRD    | DECIDED (version 0.8) |
| 5    | 6     | STALE       | HIGH   | Remove server uploads          | PRD    | FIXED                 |
| 6    | 12    | GAP         | HIGH   | Widen Q5 to all companies      | PRD    | FIXED                 |
| 7    | 7     | STALE       | HIGH   | Correct the consent notice     | PRD    | FIXED                 |
| 8    | 17    | GAP         | HIGH   | Add a safe migration command   | AGENTS | FIXED                 |
| 9    | 3     | CONFLICT    | MEDIUM | Define "Blocks"                | PRD    | DECIDED (version 0.8) |
| 10   | 15    | GAP         | MEDIUM | Define task 1                  | AGENTS | FIXED                 |
| 11   | 16    | GAP         | MEDIUM | Hand over live checks          | AGENTS | FIXED                 |
| 12   | 4     | CONFLICT    | MEDIUM | Separate F4 from F8            | PRD    | FIXED                 |
| 13   | 14    | GAP         | MEDIUM | Point to the build order       | AGENTS | FIXED                 |
| 14   | 13    | GAP         | MEDIUM | Add staging to Q15             | PRD    | FIXED                 |
| 15   | 19    | GAP         | MEDIUM | Add 50 routing requests        | PRD    | FIXED                 |
| 16   | 18    | GAP         | MEDIUM | Add Lighthouse                 | AGENTS | FIXED                 |
| 17   | 20    | GAP         | MEDIUM | Add DeepSeek Flash             | AGENTS | FIXED                 |
| 18   | 8     | STALE       | MEDIUM | Add paths, update Q10          | PRD    | FIXED                 |
| 19   | 21    | DUPLICATION | MEDIUM | Point to PRD 4.2               | AGENTS | FIXED                 |
| 20   | 9     | STALE       | MEDIUM | Rename the column              | PRD    | FIXED                 |
| 21   | 5     | CONFLICT    | LOW    | Complete the message           | PRD    | FIXED                 |
| 22   | 22    | WRONG FILE  | LOW    | Remove call settings           | PRD    | FIXED                 |
| 23   | 24    | DUPLICATION | LOW    | Add pointers                   | AGENTS | FIXED                 |
| 24   | 23    | DUPLICATION | LOW    | Remove the repeat              | PRD    | FIXED                 |
| 25   | 25    | BLOAT       | LOW    | Shorten the check              | PRD    | FIXED                 |

## 5. Owner decisions

All 3 were settled on 22 December 2026.

| Question                      | Decision                                                                                                                                                                                               | Recorded in |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| Q17: What does "Blocks" stop? | Q2 stops building F3 to F7. Q4 stops only the age and consent wording. Q10 stops only tasks that need a missing file. Every other question stops real CVs and launch, not building with fictional CVs. | PRD 5.3     |
| Q18: How is distress spotted? | A fixed phrase list plus a Gemini check. If either flags the text, Rule 11 applies.                                                                                                                    | PRD 4.2     |
| Q19: Are CV photos stored?    | Never. Each is read once and only the text is kept. The same rule was later applied to voice recordings.                                                                                               | PRD 4.1     |

## 6. Change log: PRD 0.6 to 0.7, and AGENTS.md

| Issue      | File and section            | Before                                     | After                                        |
| ---------- | --------------------------- | ------------------------------------------ | -------------------------------------------- |
| 1          | PRD 5.1                     | "until Q5 and Q14…"                        | "until Q4, Q5 and Q14…"                      |
| 2, 10      | PRD 4.2, 5.3                | "runs first, before any model…"            | Typed and spoken rules, plus Q18             |
| 3          | PRD 5.3                     | "Blocks"                                   | "Blocks [OPEN] (Q17)", plus Q17              |
| 4          | PRD 3.2                     | "switched off and the page is reopened"    | "drops, comes back and the page is reopened" |
| 5          | PRD 3.4                     | "New reviews and letters…"                 | "New reviews, letters, scans and voice…"     |
| 6          | PRD 1.3, 2.2, 3.2, 3.4, 4.1 | "Upload percentage", "uploads…"            | "Reading your file", "chooses…"              |
| 7          | PRD 1.3, 4.1                | "email and analytics", "Product analytics" | Real company types, own database             |
| 8          | PRD 4.3, 5.3                | "Where will the 8 files…"                  | Paths added, "When will the 7 files…"        |
| 9          | PRD 4.2                     | "Recommended"                              | "Chosen"                                     |
| 11         | PRD 4.1, 5.3                | None                                       | Q19                                          |
| 12, 13     | PRD 4.1, 5.3                | Q5 and Q15                                 | Wider questions                              |
| 14 to 16   | AGENTS 1.2, 5.1, 5.3        | None                                       | Build order, task 1, live checks             |
| 17, 18, 20 | AGENTS 2.1, 2.2             | None                                       | Migration, Lighthouse, DeepSeek Flash        |
| 19         | PRD 4.3                     | "20 adverts and 10 distress…"              | Adds 50 routing requests                     |
| 21, 24     | AGENTS 2.1, 3.2             | Repeated facts                             | Pointers                                     |
| 22, 23     | PRD 1.2, 4.2                | Port, thinking mode, 73 days               | Removed or shortened                         |
| 25         | PRD Reliability Check       | 2 tables                                   | Short results                                |

**Line counts:** PRD 409 to 379. AGENTS.md 140 to 144.

**Deleted, with reasons:**

- 5 MB upload time: those files no longer upload.
- Feature results table: it repeated 3.2.
- Vague words table: it was history.
- Rules row example: it repeated AGENTS.md.

## 7. Final check

| Check                        | Proof                                                            | Result |
| ---------------------------- | ---------------------------------------------------------------- | ------ |
| 1. One owner per topic       | Ownership table, 3 listed exceptions (by reading)                | Pass   |
| 2. No conflicts left         | Only Q17 to Q19 remained, since decided (by reading)             | Pass   |
| 3. References exist          | Section and Q numbers checked by script. 7 files marked missing. | Pass   |
| 4. Nothing lost              | Every edit was an exact replacement. Deletions are listed.       | Pass   |
| 5. No shared runs of 8 words | 0 found by script                                                | Pass   |
| 6. AGENTS.md size            | 144 lines, 9,563 bytes                                           | Pass   |
| 7. PRD structure             | 15 parts, 7 Must haves, 12 "done when" checks                    | Pass   |
| 8. Every issue settled       | 22 fixed, 3 decided by the owner                                 | Pass   |

**Harmonised: YES.**

## 8. What has changed since this audit

- **AGENTS.md:** the agent creates migration files but never applies them, never pushes a branch, and limits each piece to 300 changed lines. A Skill Triggers section was added.
- **PRD 0.8:** Q17, Q18 and Q19 decided.
- **PRD 0.9:** voice recordings are never stored. The skills are written, which leaves 6 missing files.
- **Still open:** 14 questions in PRD 5.3, including the data protection advice due by 31 January 2027.
- **From the later skills audit:** 2 PRD additions await the owner: a lockout message for the Sign In screen, and a limit on login requests per internet address.
