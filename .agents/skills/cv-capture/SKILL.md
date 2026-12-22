---
name: cv-capture
description: "Use when turning a user's file, photo or speech into text they can correct: CV upload, paste, PDF, Word, camera, photo shrinking, OCR, unreadable words, microphone, voice recording, transcript, Check Details. Covers src/app/add-cv/, src/app/scan-cv/, src/app/guided-form/, src/app/check-details/, src/lib/capture/ and src/app/api/capture/. Do not use for reviewing the CV or writing letters; use ai-answers."
---

Load when: the task takes in a file, photo, pasted text or voice answer, or changes Check Details.
Skip when: the text is already confirmed by the user. Use `ai-answers` from there on.

# CV capture

## Purpose

Turn whatever the user gives into plain text, mark what could not be read, and let the user correct it before anything else happens.

## Before you start

Read PRD 3.2 for the feature you are building (F2, F3 or F4), the matching screens in PRD 3.4, and cases 1 to 5 in PRD 5.2. Take all sizes, times and accuracy targets from there and from PRD 4.1.

## Steps: every input

1. Give each input its own reader in `src/lib/capture/`. All readers return the same shape: the text, the unreadable words and a reason if reading failed.
2. Send every result to Check Details. No reader may pass text straight to a review.
3. Turn each failure into the matching PRD message. Never show a raw error.
4. Save the confirmed text through `user-data`. Save nothing before Confirm except the drafts the PRD allows.

## Steps: files

1. Check the first bytes of the file to learn its real type. The name and the browser's label can both be wrong. A Word file starts like any ZIP file, so accept it only if mammoth can also open it.
2. Load each file library only when the user picks that file type, so the first visit stays small.
3. If a PDF opens but holds almost no text, treat it as a scan. If the user agrees, turn its pages into images on the device with unpdf's `renderPageAsImage`, then follow the photo steps.
4. Test with a 2-column CV. If text from the 2 columns comes out mixed, report it as a problem. Do not say "done".

## Steps: photos

1. Open the photo with `createImageBitmap`, then shrink it on the device. That function already turns the photo the right way up, so do not rotate it again.
2. Try a smaller width and a lower quality separately. Keep the setting that gets the most words right on the test photos.
3. Ask the reader to copy, not to fix: keep the spelling, keep the line order, and use the PRD's unreadable mark in place of any guess.
4. Keep the page order the user chose, and let them retake 1 page without losing the rest.

## Steps: voice

1. Ask for the microphone only after the user presses Record.
2. Check which formats the phone can record before starting. Prefer WebM. Compare any other format with Gemini's supported audio list. Plain MP4, which iPhones may record, is not on it: if that is all the phone offers, show the typing box.
3. Set a low speech bitrate so that a full-length answer fits the PRD's size limit. Test with the longest allowed clip.
4. Ask for a word-for-word transcript. Keep Pidgin as spoken; do not translate it or tidy it.
5. Hand each transcript to the distress check in `ai-answers` before using it.
6. Show the transcript under its question in the Guided Form, so the user can edit it there before Check Details.

## Steps: sending

1. Send photos and audio to the router entry point described in `ai-answers`.
2. On the server, hold the photo or audio in memory for that 1 request. Do not write it to the database, a file or a log.
3. If the item never reached the server, keep it on the screen and offer Try again. If it arrived but could not be read, ask for a new photo or recording.

## Done checklist

- [ ] Each new input ends at Check Details and can be edited there
- [ ] Unreadable words are marked in a test, and none is guessed
- [ ] A wrong file type with a changed name is refused in a test
- [ ] Photos and clips meet the size limit when made by a real phone, or the check is listed for the owner
- [ ] No photo or audio is saved anywhere after the request ends
- [ ] Accuracy runs are listed as "ready for your test", because they need live AI calls

## Example

A photo has a thumb over part of 1 line.

- Right: `Laboratory Assistant, [?] Hospital, Kaduna`
- Wrong: `Laboratory Assistant, General Hospital, Kaduna`

The second line reads better, but the hospital's name was invented.
