import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildApiMessages,
  deriveConversationTitle,
  exportConversationMarkdown,
  getInitials,
  isSafeHttpUrl,
  parseInlineMarkdown,
  parseMarkdownBlocks,
  validateAttachmentFile,
  validatePromptInput,
} from './chatHelpers';

test('deriveConversationTitle normalizes whitespace and truncates cleanly', () => {
  assert.equal(deriveConversationTitle('   '), 'New Chat');
  assert.equal(deriveConversationTitle('(a+b)^2=?'), '(a+b)^2=?');
  const long =
    'Suggest beautiful places to see on an upcoming road trip across the mountains';
  const title = deriveConversationTitle(long);
  assert.ok(title.endsWith('...'));
  assert.ok(title.length <= 44);
});

test('getInitials handles single, multi-word, and blank names', () => {
  assert.equal(getInitials('Ansh'), 'AN');
  assert.equal(getInitials('Maya Lin'), 'ML');
  assert.equal(getInitials('   '), 'VC');
});

test('validatePromptInput blocks empty messages and accepts text or attachments', () => {
  assert.equal(validatePromptInput('   ', []).valid, false);
  assert.equal(validatePromptInput('Hello VibeCheck', []).valid, true);
  assert.equal(
    validatePromptInput('', [
      { id: '1', kind: 'image', name: 'snap.png', mimeType: 'image/png', data: 'abc' },
    ]).valid,
    true,
  );
});

test('validateAttachmentFile enforces MIME allowlist and size caps', () => {
  assert.deepEqual(
    validateAttachmentFile({ name: 'photo.png', type: 'image/png', size: 1024 }),
    { valid: true, kind: 'image' },
  );
  assert.equal(
    validateAttachmentFile({ name: 'huge.png', type: 'image/png', size: 8 * 1024 * 1024 }).valid,
    false,
  );
  assert.deepEqual(
    validateAttachmentFile({ name: 'notes.md', type: 'text/markdown', size: 2048 }),
    { valid: true, kind: 'text' },
  );
  assert.equal(
    validateAttachmentFile({ name: 'malware.exe', type: 'application/octet-stream', size: 100 }).valid,
    false,
  );
});

test('buildApiMessages strips errored and empty turns', () => {
  const result = buildApiMessages([
    { id: '1', role: 'user', content: '(a+b)^2=?', createdAt: 1 },
    { id: '2', role: 'assistant', content: '', createdAt: 2, error: 'Network error' },
    { id: '3', role: 'assistant', content: '(a+b)^2 = a^2 + 2ab + b^2', createdAt: 3 },
  ]);
  assert.equal(result.length, 2);
  assert.equal(result[0].role, 'user');
  assert.equal(result[1].role, 'assistant');
});

test('isSafeHttpUrl rejects javascript and data schemes', () => {
  assert.equal(isSafeHttpUrl('https://example.com'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('parseMarkdownBlocks parses headings, code blocks, lists, and paragraphs', () => {
  const md = [
    '# Formula',
    '',
    'Here is the result:',
    '',
    '```ts',
    'const sum = (a: number, b: number) => (a + b) ** 2;',
    '```',
    '',
    '- First item',
    '- Second item',
  ].join('\n');

  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks.length, 4);
  assert.deepEqual(blocks[0], { type: 'heading', level: 1, text: 'Formula' });
  assert.deepEqual(blocks[1], { type: 'paragraph', text: 'Here is the result:' });
  assert.equal(blocks[2].type, 'code');
  assert.deepEqual(blocks[3], { type: 'ul', items: ['First item', 'Second item'] });
});

test('parseInlineMarkdown safely neutralizes unsafe links', () => {
  const tokens = parseInlineMarkdown(
    'Try **bold**, `code`, [safe](https://example.com), and [bad](javascript:alert(1)).',
  );
  assert.ok(tokens.some((t) => t.type === 'bold' && t.value === 'bold'));
  assert.ok(tokens.some((t) => t.type === 'code' && t.value === 'code'));
  assert.ok(tokens.some((t) => t.type === 'link' && t.href === 'https://example.com'));
  assert.ok(tokens.some((t) => t.type === 'text' && t.value === 'bad'));
  assert.equal(
    tokens.some((t) => t.type === 'link' && t.href.startsWith('javascript:')),
    false,
  );
});

test('exportConversationMarkdown outputs readable transcript', () => {
  const md = exportConversationMarkdown({
    id: 'c1',
    title: 'Algebra check',
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    messages: [
      { id: 'm1', role: 'user', content: '(a+b)^2=?', createdAt: 1700000000000 },
      { id: 'm2', role: 'assistant', content: '(a+b)^2 = a^2+2ab+b^2', createdAt: 1700000001000 },
    ],
  });
  assert.ok(md.includes('# Algebra check'));
  assert.ok(md.includes('### You'));
  assert.ok(md.includes('### VibeCheck'));
  assert.ok(md.includes('(a+b)^2 = a^2+2ab+b^2'));
});
