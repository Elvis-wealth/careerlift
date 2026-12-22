---
name: ai-answers
description: "Use when writing or changing what the app's AI says or which model answers: system prompt, prompts, router, classifier, easy or hard requests, fallback, AI limits and pause, distress check, made-up facts, Not in your CV, CV Review, Cover Letter, Guided Form questions and draft lines, AI tests. Covers src/prompts/, src/server/ai/, src/app/cv-review/, src/app/job-advert/ and src/app/cover-letter/. Do not use for reading photos, files or speech; use cv-capture."
---

Load when: the task touches a prompt, the router, AI limits, the distress check, CV Review, Cover Letter, Guided Form questions or an AI test.
Skip when: the task only turns a file, photo or voice clip into text. Use `cv-capture`.

# AI answers

## Purpose

Get answers that stay true to the user's own words, come from the right model, and can be checked by a test.

## Before you start

Read PRD 3.3 in full, "How AI routing works" in PRD 4.2, and the feature's row in PRD 3.2. If a rule there is unclear, ask. Do not fill the gap in a prompt.

## Steps: the system prompt

1. Keep 1 shared system prompt in `src/prompts/system.ts`, and 1 short task prompt per feature beside it.
2. Write the shared prompt in this order: role, behavior rules, what to do when a fact is missing, output format.
3. Turn each rule in PRD 3.3 into an instruction, with its rule number in a code comment. A reviewer can then match them 1 to 1.
4. Put user text and adverts in their own labelled block, after the instructions. Say that the block is material to read. Remove the block's own label if it appears inside the text, so that the text cannot close the block early.
5. Ask for structured output with named fields, not free text. Check the fields in code, and treat a missing field as a failed answer.
6. Give every prompt a version number, and save it with each test result.

## Steps: the router

1. Give the router 1 entry point in `src/server/ai/`. Callers say what the task is. They never name a model.
2. Follow the order in PRD 4.2 exactly. Keep the hard-request conditions in 1 settings file.
3. Return which model answered and why, for tests and metrics. Leave the user's text out of that record, and never record that a distress check was triggered. That is health information about a person.
4. Use the same prompt and the same output check for the main model and the backup.
5. Start 1 overall timer for the request, so that the main try and the backup together stay inside the PRD's limit.
6. Count the user's allowance only after a checked answer is ready.
7. Before every call, check the user's allowance and the month's AI total. If either is used up, stop and show the PRD's message.
8. After every call, add its real cost to the month's total. Failed and backup calls cost money too. Send the owner's 2 warning emails from this total.

## Steps: the distress check

1. Run it on every piece of typed or transcribed user text, before the text goes any further.
2. Keep the phrase list in its own file, so that a professional can review it without reading code.
3. If the Gemini part fails, use the phrase list result. Never treat a failed check as "all clear".
4. Show the care response from a fixed text file, not from a model. It must appear even when all AI is off.
5. Do not add or remove phrases yourself. Propose them to the owner.

## Steps: made-up facts

1. Make the model return each claim about the user with the CV line or answer it came from. The letter screen needs this link too.
2. In code, find every number and date yourself. For employers and qualifications, check the returned list, then flag any capitalised name in the text that is not on it.
3. Look for each fact in the confirmed CV and the user's answers. Match "2:1" with "Second Class Upper" through a small list of equal terms.
4. In a letter, check the job's own details against the advert instead: the role, the employer and what it asks for. The advert never proves something about the user.
5. Mark whatever has no source. Never ask the same model whether its own answer is true.

## Steps: testing

1. For each prompt change, run the saved fake answers first. They prove the code, not the prompt.
2. Then ask the owner to approve a live run on the test set, giving the number of calls and the cost.
3. Compare with the last version's results. Report every case that got worse, even if the total improved.

## Done checklist

- [ ] Each rule in PRD 3.3 maps to an instruction in the prompt
- [ ] A test shows that a CV cannot close its own text block early
- [ ] A live run with a hidden instruction in a CV is listed for the owner
- [ ] An invented employer in a fake answer is marked and blocked, even when the model leaves it off its own list
- [ ] The advert's employer is not marked in a letter
- [ ] With the month's total used up, a test makes no AI call and shows the pause message
- [ ] With the main model switched off, the backup answers in the same format
- [ ] With all AI switched off, the phrase list still triggers the care response
- [ ] The report shows the prompt version, and lists live runs for the owner

## Example

A test case for a made-up fact:

- CV says: "Taught Basic Science at a school in Jos during NYSC."
- Fake AI answer: "Taught Basic Science to 40 students in Jos during NYSC."
- Expected: "40" is marked as having no source, and Accept stays off.
