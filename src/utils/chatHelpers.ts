import type { ChatAttachment, ChatMessage, Conversation } from '../types/chat';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

export const ALLOWED_TEXT_EXTENSIONS = [
  '.txt',
  '.md',
  '.csv',
  '.json',
  '.js',
  '.ts',
  '.tsx',
  '.jsx',
  '.py',
  '.html',
  '.css',
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_TEXT_BYTES = 120 * 1024;
export const MAX_PROMPT_LENGTH = 16000;
export const MAX_ATTACHMENTS = 4;

export interface ApiMessagePayload {
  role: 'user' | 'assistant';
  content: string;
  attachments?: Array<{
    kind: 'image' | 'text';
    name: string;
    mimeType: string;
    data: string;
  }>;
}

export function deriveConversationTitle(content: string): string {
  const cleaned = content.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return 'New Chat';
  }
  if (cleaned.length <= 44) {
    return cleaned;
  }
  return `${cleaned.slice(0, 41).trimEnd()}...`;
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return 'VC';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function validatePromptInput(
  text: string,
  attachments: ChatAttachment[],
): { valid: true } | { valid: false; error: string } {
  const trimmed = text.trim();
  if (!trimmed && attachments.length === 0) {
    return { valid: false, error: 'Enter a prompt or attach a file to start.' };
  }
  if (trimmed.length > MAX_PROMPT_LENGTH) {
    return { valid: false, error: `Prompt must be ${MAX_PROMPT_LENGTH.toLocaleString()} characters or fewer.` };
  }
  if (attachments.length > MAX_ATTACHMENTS) {
    return { valid: false, error: `You can attach up to ${MAX_ATTACHMENTS} files per message.` };
  }
  return { valid: true };
}

export function validateAttachmentFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true; kind: 'image' | 'text' } | { valid: false; error: string } {
  const lowerType = file.type.toLowerCase();
  const lowerName = file.name.toLowerCase();

  if (ALLOWED_IMAGE_MIME_TYPES.includes(lowerType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    if (file.size > MAX_IMAGE_BYTES) {
      return { valid: false, error: `"${file.name}" exceeds the 5 MB image limit.` };
    }
    return { valid: true, kind: 'image' };
  }

  const isTextExt = ALLOWED_TEXT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (lowerType.startsWith('text/') || lowerType === 'application/json' || isTextExt) {
    if (file.size > MAX_TEXT_BYTES) {
      return { valid: false, error: `"${file.name}" exceeds the 120 KB text file limit.` };
    }
    return { valid: true, kind: 'text' };
  }

  return {
    valid: false,
    error: `Unsupported file type for "${file.name}". Upload PNG, JPEG, WebP, GIF, or text/code files.`,
  };
}

export function buildApiMessages(messages: ChatMessage[]): ApiMessagePayload[] {
  return messages
    .filter((msg) => !msg.error && (msg.content.trim().length > 0 || (msg.attachments?.length ?? 0) > 0))
    .map((msg) => ({
      role: msg.role,
      content: msg.content.trim(),
      attachments:
        msg.attachments && msg.attachments.length > 0
          ? msg.attachments.map((att) => ({
              kind: att.kind,
              name: att.name,
              mimeType: att.mimeType,
              data: att.data,
            }))
          : undefined,
    }));
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function exportConversationMarkdown(conversation: Conversation): string {
  const lines: string[] = [
    `# ${conversation.title}`,
    '',
    `Exported from VibeCheck · ${new Date(conversation.updatedAt).toLocaleString()}`,
    '',
    '---',
    '',
  ];

  for (const msg of conversation.messages) {
    const speaker = msg.role === 'user' ? 'You' : 'VibeCheck';
    lines.push(`### ${speaker}`);
    lines.push('');
    if (msg.attachments && msg.attachments.length > 0) {
      lines.push(
        `Attachments: ${msg.attachments.map((att) => `\`${att.name}\``).join(', ')}`,
      );
      lines.push('');
    }
    lines.push(msg.error ? `> Error: ${msg.error}` : msg.content);
    lines.push('');
  }

  return lines.join('\n').trimEnd() + '\n';
}

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'blockquote'; text: string };

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([a-zA-Z0-9_+-]*)\s*$/);
    if (fenceMatch) {
      const language = fenceMatch[1] || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        i += 1;
      }
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(headingMatch[1].length, 4) as 1 | 2 | 3 | 4;
      blocks.push({ type: 'heading', level, text: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join('\n').trim() });
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (preserve intentional single line breaks inside short answers)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].match(/^```/) &&
      !lines[i].match(/^(#{1,4})\s+/) &&
      !lines[i].startsWith('>') &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') });
  }

  return blocks;
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

const INLINE_PATTERN =
  /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\[[^\]]+\]\([^)]+\)|\*[^*\s][^*]*\*)/g;

export function parseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, start) });
    }
    const raw = match[0];

    if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else if (
      (raw.startsWith('**') && raw.endsWith('**')) ||
      (raw.startsWith('__') && raw.endsWith('__'))
    ) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('[') && raw.includes('](') && raw.endsWith(')')) {
      const splitIdx = raw.indexOf('](');
      const label = raw.slice(1, splitIdx);
      const href = raw.slice(splitIdx + 2, -1).trim();
      if (isSafeHttpUrl(href)) {
        tokens.push({ type: 'link', label, href });
      } else {
        tokens.push({ type: 'text', value: label });
      }
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push({ type: 'italic', value: raw.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', value: raw });
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
