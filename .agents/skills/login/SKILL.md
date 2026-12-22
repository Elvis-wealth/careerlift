---
name: login
description: "Use when building, changing or testing sign-in: emailed codes, resend, wrong or expired codes, lockout, sessions, sign-out, Better Auth, Nodemailer or Brevo. Covers src/app/sign-in/, src/app/api/auth/, src/server/auth/ and src/server/email/. Do not use for consent, the age box or account deletion; use user-data."
---
Load when: the task touches sign-in, login codes, sessions, sign-out or login emails.
Skip when: the task is about consent, age, stored CVs or deleting an account. Use `user-data`.

# Login

## Purpose
Build sign-in so that only the person who owns the email address gets in, and a code cannot be guessed or reused.

## Before you start
Read PRD 3.2 (F1), PRD 3.4 (Sign In) and the "Security: login" row in PRD 4.1. Take every limit from there. Better Auth's defaults do not match them.

## Steps
1. Put the Better Auth setup in `src/server/auth/` and its route in `src/app/api/auth/[...all]/`.
2. Create the auth object once, using the shared database client from `src/server/data/`.
3. Turn on the `emailOTP` plugin. Set these options yourself, because the defaults are wrong for this project:
   - `expiresIn`: the default is shorter than the PRD's. The value is in seconds.
   - `allowedAttempts`: the default is lower than the PRD's.
   - `storeOTP: "hashed"`: the default saves codes as readable text.
4. Build the lockout yourself. The plugin cancels a code after too many wrong tries, but it does not lock the email address.
   - Count wrong tries per email address in the database, not in memory. Vercel can run more than 1 copy of the app, and copies do not share memory.
   - Check the lock before sending a code and before checking one, so that Resend cannot get around it.
   - Count each try before checking its code, in 1 atomic database update (an update that cannot overlap with another). Otherwise 20 guesses sent at once could count as 1.
   - Reset the count after a successful sign-in.
5. Turn on Better Auth's rate limit with `storage: "database"`, for the same reason. It is off in development, so set `enabled: true` when testing it.
   - Set `rateLimit` inside `emailOTP` too. Its default allows 3 requests in 60 seconds, which stops a user before the PRD's lock can.
   - The limit counts per internet address, and phones on 1 mobile network can share an address. Ask the owner for the number.
   - Set `advanced.ipAddress.ipAddressHeaders` to `["x-vercel-forwarded-for"]`, the header Vercel uses for the visitor's address.
6. Send the email from `src/server/email/`, and wait for the mail service to accept it before replying. Do not move it into the background with Next.js `after`: that is not retried, and the user would never learn that it failed. If the send fails, show an error with a way to try again.
7. Show the same message whether or not the email address already has an account. While an address is locked, say so on the screen. If PRD 3.4 has no message for it, ask the owner for one.
8. If a table is needed, propose it and follow the migration rules in AGENTS.md.
9. On sign-out, end the session on the server, then run the device clean-up in `user-data`.

## Tests to write
Use a fake mail sender that keeps the last code in memory.
- A correct code signs the user in, and the same code fails the second time.
- An expired code fails. Move the clock forward in the test; do not wait.
- The last allowed wrong try locks the email address, and a new code does not unlock it.
- The lock ends on time.
- Asking for a new code cancels the old one.
- A signed-out session cannot open Home.

## Done checklist
- [ ] Every limit matches PRD 4.1, and each has a test
- [ ] Codes are hashed in the database
- [ ] The lockout survives a server restart
- [ ] A test sends all wrong tries at the same moment, and every one is counted
- [ ] A test uses every allowed try within 1 minute, and the PRD's lock is what stops it
- [ ] No test sends a real email
- [ ] The owner has a "ready for your test" list for 1 real email to Gmail and 1 to Yahoo

## Example
Task: "Add the resend button."

1. Test first: ask for code A, ask for code B, then sign in with A. Expect a failure.
2. Test the lock: lock the address, press Resend, and expect no email.
3. Build the button. Run both tests.
4. Report, listing the Gmail and Yahoo checks for the owner.
