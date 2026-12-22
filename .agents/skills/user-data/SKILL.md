---
name: user-data
description: "Use when building or changing anything that saves, shows, shares or deletes personal data: consent, age box, privacy notice, Home list, saved CVs and letters, access checks, retention, account deletion, sign-out clean-up. Covers src/app/consent/, src/app/account/, src/app/home/, src/server/data/ and prisma/. Also run by hand for the privacy check before launch. Do not use for login codes; use login."
---

Load when: the task saves, reads, shares or deletes anything about a user, or the owner asks for the privacy check.
Skip when: the task is only about login codes, reading a file into text or writing prompts.

Mode: automatic for building. **MANUAL** for the privacy check: only the owner starts it.

# User data

## Purpose

Make sure each user's data is saved with permission, seen only by them, and gone when they delete it.

## Before you start

Read every "Privacy" and "Security" row in PRD 4.1, and Q4, Q5, Q13 and Q14 in PRD 5.3. If a number is still open, use the PRD's current value in a named setting, so that it can change in 1 place. For Q4, stop: the owner supplies the age and consent wording.

## Steps: saving and showing data

1. Before adding a field, write down why the app needs it. If no feature uses it, do not save it.
2. Put every database read and write for user data in `src/server/data/`. Screens and routes call those functions.
3. Take the user's id from the session on the server. Never accept it from the page, the address or the request body.
4. Put the user's id in the query itself. Do not fetch a record first and check its owner afterwards.
5. Return "not found" for a record that belongs to someone else. "Not allowed" reveals that it exists.
6. Check consent on the server for every route that takes in CV data. Hiding a button is not a check. Check again on every AI request, so that withdrawing consent takes effect at once.
7. Save the date and the notice version with each consent, so the owner can show what the user agreed to.

## Steps: deleting data

1. List every place the data lives: tables (login, lockout and rate-limit rows included), backups, drafts on the device, offline caches, and companies that received it.
2. Hide the data first, then erase it. Make the erase safe to run twice.
3. At sign-out and at deletion, clear drafts and any offline copy of Home. A shared laptop must show nothing.
4. For copies you cannot erase, check that the privacy notice says so.
5. Write the clean-up for expired accounts and old drafts as 1 function with its own test. Ask the owner how to schedule it, because AGENTS.md names no scheduler.

## MANUAL: privacy check before launch

Run this only when the owner asks for it by name. Change no code while it runs.

1. Make 2 fictional users, A and B. Give each a CV and a letter.
2. As A, try to open, change, download and delete each of B's items by its address.
3. Search logs, metric events and error messages for A's name, email address and CV text.
4. Delete A. Look for A in every place on the deletion list except backups. List backups as a check for the owner on the PRD's final erase day.
5. List every company that receives data, and compare the list with the privacy notice.
6. Report each finding as: what was tried | what happened | pass or fail | fix needed.

## Done checklist

- [ ] A test proves user B gets "not found" for each new route
- [ ] A test proves the route refuses a user with no consent
- [ ] Nothing new is saved without a reason written in the plan
- [ ] The deletion list includes any new place that data now lives
- [ ] Any open question that affects the work is named in the report

## Example

Fetching 1 CV, with the owner inside the query:

```ts
const cv = await db.cv.findFirst({ where: { id: cvId, userId: session.user.id } });
if (!cv) return notFound();
```
