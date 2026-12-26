import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  parseInlineMarkdown,
  parseMarkdownBlocks,
  type InlineToken,
  type MarkdownBlock,
} from '../utils/chatHelpers';

interface MarkdownMessageProps {
  content: string;
  streaming?: boolean;
}

function renderInline(tokens: InlineToken[], keyPrefix: string) {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-white">
            {token.value}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic text-zinc-100">
            {token.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={key}
            className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[0.875em] text-purple-200"
          >
            {token.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={key}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-300 underline decoration-blue-400/50 underline-offset-2 transition-colors hover:text-blue-200"
          >
            {token.label}
          </a>
        );
      default:
        return <span key={key}>{token.value}</span>;
    }
  });
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-2xl bg-[#111114] ring-1 ring-white/10">
      <div className="flex items-center justify-between border-b border-white/8 px-3.5 py-2 text-xs text-zinc-400">
        <span className="font-mono">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${language} code`}
          className="inline-flex min-h-[28px] items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="vc-scroll overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-zinc-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderBlock(block: MarkdownBlock, index: number) {
  switch (block.type) {
    case 'code':
      return <CodeBlock key={`b-${index}`} language={block.language} code={block.code} />;
    case 'heading': {
      const sizeClass =
        block.level === 1
          ? 'text-lg font-semibold text-white mt-3 mb-1.5'
          : block.level === 2
            ? 'text-base font-semibold text-white mt-3 mb-1'
            : 'text-[15px] font-semibold text-white mt-2.5 mb-1';
      return (
        <h3 key={`b-${index}`} className={sizeClass}>
          {renderInline(parseInlineMarkdown(block.text), `h-${index}`)}
        </h3>
      );
    }
    case 'blockquote':
      return (
        <blockquote
          key={`b-${index}`}
          className="my-2 rounded-xl bg-white/5 px-3.5 py-2.5 text-[14px] leading-relaxed text-zinc-200 ring-1 ring-white/10"
        >
          {renderInline(parseInlineMarkdown(block.text), `q-${index}`)}
        </blockquote>
      );
    case 'ul':
      return (
        <ul key={`b-${index}`} className="my-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-zinc-100">
          {block.items.map((item, idx) => (
            <li key={`ul-${index}-${idx}`}>
              {renderInline(parseInlineMarkdown(item), `ul-${index}-${idx}`)}
            </li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol key={`b-${index}`} className="my-2 list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed text-zinc-100">
          {block.items.map((item, idx) => (
            <li key={`ol-${index}-${idx}`}>
              {renderInline(parseInlineMarkdown(item), `ol-${index}-${idx}`)}
            </li>
          ))}
        </ol>
      );
    default:
      return (
        <p key={`b-${index}`} className="whitespace-pre-wrap text-[15px] leading-relaxed text-[#f2f2f7]">
          {renderInline(parseInlineMarkdown(block.text), `p-${index}`)}
        </p>
      );
  }
}

export function MarkdownMessage({ content, streaming }: MarkdownMessageProps) {
  if (!content && streaming) {
    return (
      <div className="inline-flex items-center gap-1.5 py-1.5" aria-label="VibeCheck is thinking">
        <span className="h-2 w-1 rounded-full bg-white/70" style={{ animation: 'vc-pulse-bar 900ms ease-in-out infinite' }} />
        <span className="h-3 w-1 rounded-full bg-white/85" style={{ animation: 'vc-pulse-bar 900ms ease-in-out 150ms infinite' }} />
        <span className="h-2 w-1 rounded-full bg-white/70" style={{ animation: 'vc-pulse-bar 900ms ease-in-out 300ms infinite' }} />
      </div>
    );
  }

  const blocks = parseMarkdownBlocks(content);
  return (
    <div className="space-y-2 break-words">
      {blocks.map((block, index) => renderBlock(block, index))}
      {streaming ? (
        <span
          className="animate-vc-cursor ml-1 inline-block h-4 w-1.5 rounded-full bg-blue-300 align-middle"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
