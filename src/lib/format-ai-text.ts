/**
 * Enforces the no-asterisk, no-em-dash output rule on AI text
 * while keeping line breaks, headings (#), bullet (- ), and numbered (1. ) markers.
 */
export function sanitizeAiOutput(text: string): string {
  return text.replaceAll("*", "").replace(/\s*[—–]\s*/g, ", ");
}

export type MessageBlock =
  | { kind: "title"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "bullet-list"; items: string[] }
  | { kind: "number-list"; items: string[] };

const NUMBER_ITEM_RE = /^\d+\.\s+(.*)$/;
const BULLET_ITEM_RE = /^-\s+(.*)$/;
const HEADING_RE = /^#{2,6}\s+(.*)$/;
const TITLE_RE = /^#\s+(.*)$/;

function pushListItem(
  blocks: MessageBlock[],
  kind: "bullet-list" | "number-list",
  item: string,
): void {
  const last = blocks[blocks.length - 1];
  if (last && last.kind === kind) {
    last.items.push(item);
    return;
  }
  blocks.push({ kind, items: [item] });
}

function classifyLine(trimmed: string, blocks: MessageBlock[]): void {
  const titleText = TITLE_RE.exec(trimmed)?.[1];
  if (titleText !== undefined) {
    blocks.push({ kind: "title", text: titleText });
    return;
  }
  const headingText = HEADING_RE.exec(trimmed)?.[1];
  if (headingText !== undefined) {
    blocks.push({ kind: "heading", text: headingText });
    return;
  }
  const bulletText = BULLET_ITEM_RE.exec(trimmed)?.[1];
  if (bulletText !== undefined) {
    pushListItem(blocks, "bullet-list", bulletText);
    return;
  }
  const numberText = NUMBER_ITEM_RE.exec(trimmed)?.[1];
  if (numberText !== undefined) {
    pushListItem(blocks, "number-list", numberText);
    return;
  }
  blocks.push({ kind: "paragraph", text: trimmed });
}

/**
 * Splits sanitized AI text into structured paragraph, heading, and list blocks.
 */
export function parseMessageBlocks(rawText: string): MessageBlock[] {
  const cleaned = sanitizeAiOutput(rawText);
  const blocks: MessageBlock[] = [];
  for (const line of cleaned.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    classifyLine(trimmed, blocks);
  }
  return blocks;
}
