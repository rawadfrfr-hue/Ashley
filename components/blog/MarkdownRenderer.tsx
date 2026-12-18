import React from 'react';
import Link from 'next/link';
import { isSafeHttpOrRelativeUrl } from '@/lib/cms-types';

interface MarkdownRendererProps {
  content: string;
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches: ![alt](url), [label](url), **bold**, *italic*, `code`
  const tokenRegex =
    /(!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const tokenKey = `${keyPrefix}-${idx++}`;

    if (match[2] !== undefined && match[3] !== undefined) {
      // Image: ![alt](url)
      const alt = match[2];
      const src = match[3].trim();
      if (isSafeHttpOrRelativeUrl(src) && src.length > 0) {
        nodes.push(
          <img
            key={tokenKey}
            src={src}
            alt={alt || 'Blog illustration'}
            referrerPolicy="no-referrer"
            className="my-4 rounded-xl border border-slate-200 max-h-[420px] w-auto object-cover"
          />
        );
      } else {
        nodes.push(alt);
      }
    } else if (match[4] !== undefined && match[5] !== undefined) {
      // Link: [label](url)
      const label = match[4];
      const href = match[5].trim();
      if (isSafeHttpOrRelativeUrl(href) && href.length > 0) {
        if (href.startsWith('/')) {
          nodes.push(
            <Link
              key={tokenKey}
              href={href}
              className="text-[#1877F2] font-medium underline underline-offset-2 decoration-[#1877F2]/40 hover:decoration-[#1877F2] transition-colors"
            >
              {label}
            </Link>
          );
        } else {
          nodes.push(
            <a
              key={tokenKey}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1877F2] font-medium underline underline-offset-2 decoration-[#1877F2]/40 hover:decoration-[#1877F2] transition-colors"
            >
              {label}
            </a>
          );
        }
      } else {
        nodes.push(label);
      }
    } else if (match[6] !== undefined) {
      nodes.push(
        <strong key={tokenKey} className="font-semibold text-slate-900">
          {match[6]}
        </strong>
      );
    } else if (match[7] !== undefined) {
      nodes.push(
        <em key={tokenKey} className="italic text-slate-800">
          {match[7]}
        </em>
      );
    } else if (match[8] !== undefined) {
      nodes.push(
        <code
          key={tokenKey}
          className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 font-mono text-[0.875em] text-slate-800"
        >
          {match[8]}
        </code>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre
          key={`block-${blockKey++}`}
          className="my-5 p-4 rounded-xl bg-slate-900 text-slate-100 text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`block-${blockKey++}`} className="my-7 border-slate-200" />);
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const key = `block-${blockKey++}`;
      if (level === 1) {
        blocks.push(
          <h2 key={key} className="text-2xl font-bold text-slate-900 tracking-tight mt-8 mb-3 text-balance">
            {renderInline(headingText, key)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h2 key={key} className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-8 mb-3 text-balance">
            {renderInline(headingText, key)}
          </h2>
        );
      } else if (level === 3) {
        blocks.push(
          <h3 key={key} className="text-lg font-semibold text-slate-900 mt-6 mb-2.5">
            {renderInline(headingText, key)}
          </h3>
        );
      } else {
        blocks.push(
          <h4 key={key} className="text-base font-semibold text-slate-900 mt-5 mb-2">
            {renderInline(headingText, key)}
          </h4>
        );
      }
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const key = `block-${blockKey++}`;
      blocks.push(
        <blockquote
          key={key}
          className="my-6 px-5 py-4 rounded-xl bg-slate-50 border border-slate-200/90 text-sm sm:text-[15px] text-slate-700 leading-relaxed"
        >
          {renderInline(quoteLines.join(' '), key)}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      const key = `block-${blockKey++}`;
      blocks.push(
        <ul key={key} className="my-4 space-y-2 pl-5 list-disc text-[15px] sm:text-base text-slate-700 leading-relaxed">
          {items.map((item, idx) => (
            <li key={`${key}-li-${idx}`} className="pl-1">
              {renderInline(item, `${key}-li-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      const key = `block-${blockKey++}`;
      blocks.push(
        <ol key={key} className="my-4 space-y-2.5 pl-5 list-decimal text-[15px] sm:text-base text-slate-700 leading-relaxed">
          {items.map((item, idx) => (
            <li key={`${key}-ol-${idx}`} className="pl-1">
              {renderInline(item, `${key}-ol-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph (consume consecutive non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const key = `block-${blockKey++}`;
    blocks.push(
      <p key={key} className="my-4 text-[15px] sm:text-base text-slate-700 leading-[1.75]">
        {renderInline(paraLines.join(' '), key)}
      </p>
    );
  }

  return <div className="max-w-none">{blocks}</div>;
}
