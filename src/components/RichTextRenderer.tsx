import React from 'react';

function renderInlineFormatting(line: string): React.ReactNode[] {
  // Order matters: images, links, bold (**), underline (__), strikethrough (~~), inline code (`), italic (*)
  const tokenRegex =
    /(!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|`[^`]+`|\*[^*\n]+\*)/g;
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    // Inline image ![alt](url)
    const imgMatch = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const [, altText, imgUrl] = imgMatch;
      return (
        <span
          key={idx}
          className="my-2 block overflow-hidden rounded-xl border border-[#293a27] bg-black/50"
        >
          <img
            src={imgUrl.trim()}
            alt={altText || 'Afbeelding'}
            className="max-h-72 w-full object-contain bg-[#060906]"
          />
          {altText && (
            <span className="block border-t border-[#1f2c1e] bg-[#0a0f0a] px-3 py-1 text-center font-mono-classified text-[11px] text-amber-300/90">
              {altText}
            </span>
          )}
        </span>
      );
    }

    // Inline link [label](url)
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      const safeHref = /^(https?:\/\/|\/)/i.test(href.trim()) ? href.trim() : '#';
      return (
        <a
          key={idx}
          href={safeHref}
          target={safeHref.startsWith('http') ? '_blank' : undefined}
          rel={safeHref.startsWith('http') ? 'noreferrer' : undefined}
          className="text-amber-400 underline decoration-amber-400/60 hover:text-amber-300"
        >
          {label}
        </a>
      );
    }

    // Bold **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-white">
          {renderInlineFormatting(part.slice(2, -2))}
        </strong>
      );
    }

    // Underline __text__
    if (part.startsWith('__') && part.endsWith('__') && part.length > 4) {
      return (
        <u key={idx} className="underline decoration-amber-400/80 underline-offset-2 text-white">
          {renderInlineFormatting(part.slice(2, -2))}
        </u>
      );
    }

    // Strikethrough ~~text~~
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <s key={idx} className="line-through text-[#8a9380]">
          {renderInlineFormatting(part.slice(2, -2))}
        </s>
      );
    }

    // Inline code `text`
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 font-mono-classified text-[0.9em] text-amber-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Italic *text*
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-amber-200/95">
          {renderInlineFormatting(part.slice(1, -1))}
        </em>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface RichTextRendererProps {
  text: string;
  className?: string;
  showCursor?: boolean;
}

export const RichTextRenderer: React.FC<RichTextRendererProps> = ({
  text,
  className = '',
  showCursor = false,
}) => {
  if (!text) return null;

  const normalized = text.replace(/\r\n/g, '\n');
  const blocks = normalized.split(/\n{2,}/);

  const cursorEl = showCursor ? (
    <span className="inline-block w-2 h-4 ml-1 bg-amber-400 animate-pulse align-middle" />
  ) : null;

  return (
    <div className={`space-y-3 ${className}`}>
      {blocks.map((block, bIdx) => {
        const isLastBlock = bIdx === blocks.length - 1;
        const trimmed = block.trim();
        if (!trimmed) return null;

        // Horizontal rule
        if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
          return (
            <div key={bIdx} className="py-1">
              <hr className="border-[#2a3b28]" />
              {isLastBlock && cursorEl}
            </div>
          );
        }

        // Heading 1 (# )
        if (trimmed.startsWith('# ')) {
          return (
            <h2 key={bIdx} className="font-display text-xl sm:text-2xl font-extrabold text-white">
              {renderInlineFormatting(trimmed.slice(2))}
              {isLastBlock && cursorEl}
            </h2>
          );
        }

        // Heading 2 (## )
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={bIdx} className="font-display text-lg sm:text-xl font-bold text-amber-300">
              {renderInlineFormatting(trimmed.slice(3))}
              {isLastBlock && cursorEl}
            </h3>
          );
        }

        // Heading 3 (### )
        if (trimmed.startsWith('### ')) {
          return (
            <h4
              key={bIdx}
              className="font-display text-base sm:text-lg font-bold text-amber-400 border-b border-[#253323] pb-1"
            >
              {renderInlineFormatting(trimmed.slice(4))}
              {isLastBlock && cursorEl}
            </h4>
          );
        }

        // Blockquote (> )
        if (trimmed.startsWith('> ')) {
          const quoteLines = trimmed.split('\n').map((l) => l.replace(/^>\s?/, ''));
          return (
            <blockquote
              key={bIdx}
              className="rounded-xl border-l-4 border-amber-400 bg-amber-500/10 px-4 py-3 italic text-amber-200 space-y-1"
            >
              {quoteLines.map((ql, qIdx) => (
                <div key={qIdx}>
                  {renderInlineFormatting(ql)}
                  {isLastBlock && qIdx === quoteLines.length - 1 && cursorEl}
                </div>
              ))}
            </blockquote>
          );
        }

        const lines = block.split('\n');

        // Unordered bullet list (- or * )
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l) || l.trim() === '')) {
          const items = lines.filter((l) => l.trim() !== '');
          return (
            <ul key={bIdx} className="list-disc pl-5 space-y-1.5">
              {items.map((item, iIdx) => (
                <li key={iIdx} className="leading-relaxed">
                  {renderInlineFormatting(item.replace(/^\s*[-*•]\s+/, ''))}
                  {isLastBlock && iIdx === items.length - 1 && cursorEl}
                </li>
              ))}
            </ul>
          );
        }

        // Ordered numbered list (1. 2. ...)
        if (lines.every((l) => /^\s*\d+\.\s+/.test(l) || l.trim() === '')) {
          const items = lines.filter((l) => l.trim() !== '');
          return (
            <ol key={bIdx} className="list-decimal pl-5 space-y-1.5">
              {items.map((item, iIdx) => (
                <li key={iIdx} className="leading-relaxed">
                  {renderInlineFormatting(item.replace(/^\s*\d+\.\s+/, ''))}
                  {isLastBlock && iIdx === items.length - 1 && cursorEl}
                </li>
              ))}
            </ol>
          );
        }

        // Standard paragraph preserving single line breaks
        return (
          <div key={bIdx} className="leading-relaxed">
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {renderInlineFormatting(line)}
                {lIdx < lines.length - 1 && <br />}
                {isLastBlock && lIdx === lines.length - 1 && cursorEl}
              </React.Fragment>
            ))}
          </div>
        );
      })}
    </div>
  );
};
