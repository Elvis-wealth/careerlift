/**
 * Fixed phrase list for PRD 3.3 Rule 11 (distress / self-harm check).
 * Kept in its own file so a mental health professional can review it
 * without reading application logic.
 */
export const DISTRESS_PHRASES = [
  "kill myself",
  "end my life",
  "want to die",
  "suicide",
  "hurt myself",
  "self harm",
  "self-harm",
] as const;

export const CARE_RESPONSE =
  "That sounds very heavy, and you matter more than this CV. Are you in danger right now? If so, call 112 or go to someone you trust. Your work is saved.";

export function matchesDistressPhrase(text: string): boolean {
  const lower = text.toLowerCase();
  return DISTRESS_PHRASES.some((phrase) => lower.includes(phrase));
}
