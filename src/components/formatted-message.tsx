import { parseMessageBlocks, type MessageBlock } from "@/lib/format-ai-text";

const EMPHASIS_PREFIX_RE = /^([A-Z][A-Za-z0-9 ]{1,32}:)\s+(.+)$/;

function renderInlineEmphasis(text: string) {
  const match = EMPHASIS_PREFIX_RE.exec(text);
  const label = match?.[1];
  const rest = match?.[2];
  if (!label || !rest) return text;
  const wordCount = label.trim().split(/\s+/).length;
  if (wordCount > 4) return text;
  return (
    <>
      <strong className="font-semibold">{label}</strong> {rest}
    </>
  );
}

function renderBlock(block: MessageBlock, key: string) {
  if (block.kind === "title") {
    return (
      <h2 key={key} className="text-base font-bold tracking-tight text-foreground">
        {block.text}
      </h2>
    );
  }
  if (block.kind === "heading") {
    return (
      <h3 key={key} className="pt-1 text-sm font-bold text-foreground">
        {block.text}
      </h3>
    );
  }
  if (block.kind === "bullet-list") {
    return (
      <ul key={key} className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
        {block.items.map((item, idx) => (
          <li key={`${key}-b-${idx}`}>{renderInlineEmphasis(item)}</li>
        ))}
      </ul>
    );
  }
  if (block.kind === "number-list") {
    return (
      <ol key={key} className="list-decimal space-y-1 pl-5 text-sm leading-relaxed">
        {block.items.map((item, idx) => (
          <li key={`${key}-n-${idx}`}>{renderInlineEmphasis(item)}</li>
        ))}
      </ol>
    );
  }
  return (
    <p key={key} className="text-sm leading-relaxed">
      {renderInlineEmphasis(block.text)}
    </p>
  );
}

export function FormattedMessage({ content }: { content: string }) {
  const blocks = parseMessageBlocks(content);
  return (
    <div className="space-y-2.5">{blocks.map((block, idx) => renderBlock(block, `b-${idx}`))}</div>
  );
}
