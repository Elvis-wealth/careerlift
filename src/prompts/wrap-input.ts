import { SYSTEM_PROMPT } from "@/prompts/system";

export type InputBlockLabel = "cv" | "advert" | "answers";

export interface CoachingInputSections {
  cv?: string;
  advert?: string;
  answers?: string;
}

const ALL_LABELS: readonly InputBlockLabel[] = ["cv", "advert", "answers"];

function stripReservedTags(rawText: string): string {
  let cleaned = rawText;
  for (const label of ALL_LABELS) {
    const tagPattern = new RegExp(`</?${label}>`, "gi");
    cleaned = cleaned.replace(tagPattern, "");
  }
  return cleaned;
}

/**
 * Wraps untrusted user material in <cv>, <advert>, or <answers>
 * and removes those labels if they appear inside the text.
 */
export function wrapLabeledBlock(label: InputBlockLabel, rawText: string): string {
  const safeText = stripReservedTags(rawText).trim();
  return `<${label}>\n${safeText}\n</${label}>`;
}

/**
 * Builds labelled input blocks for any combination of CV, advert, and user answers.
 */
export function wrapCoachingInput(sections: CoachingInputSections): string {
  const blocks: string[] = [];
  if (sections.cv !== undefined) blocks.push(wrapLabeledBlock("cv", sections.cv));
  if (sections.advert !== undefined) blocks.push(wrapLabeledBlock("advert", sections.advert));
  if (sections.answers !== undefined) blocks.push(wrapLabeledBlock("answers", sections.answers));
  return blocks.join("\n\n");
}

/**
 * Always sends SYSTEM_PROMPT first, followed by the feature's short task prompt,
 * for both Gemini and DeepSeek calls.
 */
export function buildCoachingSystemPrompt(taskPrompt: string): string {
  const trimmedTask = taskPrompt.trim();
  return trimmedTask ? `${SYSTEM_PROMPT}\n\n${trimmedTask}` : SYSTEM_PROMPT;
}
