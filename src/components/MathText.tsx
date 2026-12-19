import React from 'react';
import katex from 'katex';

interface MathTextProps {
  content: string;
  className?: string;
}

function renderLatex(latex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return latex;
  }
}

function renderInlineSegments(text: string, keyPrefix: string): React.ReactNode[] {
  // Match inline math $...$ or bold **...**
  const regex = /(\$(?:\\.|[^$])+\$|\*\*[^*]+\*\*)/g;
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const latex = part.slice(1, -1);
      return (
        <span
          key={key}
          className="inline-block align-baseline"
          dangerouslySetInnerHTML={{ __html: renderLatex(latex, false) }}
        />
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-[#0F172A]">
          {renderInlineSegments(part.slice(2, -2), key)}
        </strong>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export const MathText: React.FC<MathTextProps> = ({ content, className = '' }) => {
  // Split display math blocks $$...$$ first
  const blocks = content.split(/(\$\$[\s\S]*?\$\$)/g);

  return (
    <div className={`space-y-2 leading-relaxed ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.startsWith('$$') && block.endsWith('$$') && block.length > 4) {
          const latex = block.slice(2, -2).trim();
          return (
            <div
              key={`disp-${bIdx}`}
              className="my-2 overflow-x-auto py-1 text-center"
              dangerouslySetInnerHTML={{ __html: renderLatex(latex, true) }}
            />
          );
        }

        const lines = block.split('\n').filter((line) => line.trim() !== '');
        if (lines.length === 0) return null;

        const bulletItems: string[] = [];
        const nodes: React.ReactNode[] = [];

        const flushBullets = (suffix: string) => {
          if (bulletItems.length === 0) return;
          const items = [...bulletItems];
          bulletItems.length = 0;
          nodes.push(
            <ul key={`ul-${bIdx}-${suffix}`} className="list-disc space-y-1.5 pl-5">
              {items.map((item, iIdx) => (
                <li key={`li-${bIdx}-${suffix}-${iIdx}`}>
                  {renderInlineSegments(item, `li-${bIdx}-${suffix}-${iIdx}`)}
                </li>
              ))}
            </ul>
          );
        };

        lines.forEach((line, lIdx) => {
          const trimmed = line.trim();
          if (trimmed.startsWith('- ')) {
            bulletItems.push(trimmed.slice(2));
          } else {
            flushBullets(String(lIdx));
            nodes.push(
              <p key={`p-${bIdx}-${lIdx}`}>
                {renderInlineSegments(trimmed, `p-${bIdx}-${lIdx}`)}
              </p>
            );
          }
        });
        flushBullets('end');

        return <React.Fragment key={`blk-${bIdx}`}>{nodes}</React.Fragment>;
      })}
    </div>
  );
};
