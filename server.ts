import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DEFAULT_MODEL = 'gemini-helium';

const MAX_MESSAGES = 40;
const MAX_TEXT_LENGTH = 16000;
const MAX_ATTACHMENTS_PER_MESSAGE = 4;
const MAX_BASE64_LENGTH = 7 * 1024 * 1024; // ~5MB binary image

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const ALLOWED_THINKING_LEVELS = new Set(['minimal', 'low', 'medium', 'high']);

type IncomingAttachment = {
  kind: 'image' | 'text';
  name: string;
  mimeType: string;
  data: string;
};

type IncomingMessage = {
  role: 'user' | 'assistant';
  content: string;
  attachments?: IncomingAttachment[];
};

const SYSTEM_INSTRUCTION =
  'You are VibeCheck, a sharp, warm, and concise AI companion designed for speed and clarity. ' +
  'Answer math, coding, writing, travel, and everyday questions directly without filler or robotic preamble. ' +
  'For short factual or math questions like "(a+b)^2=?", open immediately with the direct answer in plain readable form ' +
  '(e.g., "(a+b)^2 = a^2 + 2ab + b^2") before adding any brief extra explanation only if genuinely helpful. ' +
  'Use clean Markdown formatting (headings, bullet lists, fenced code blocks with language tags) when structure helps readability.';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function validateAndSanitizeMessages(raw: unknown): IncomingMessage[] | string {
  if (!Array.isArray(raw) || raw.length === 0) {
    return 'Request must include a non-empty messages array.';
  }
  if (raw.length > MAX_MESSAGES) {
    raw = raw.slice(-MAX_MESSAGES);
  }

  const sanitized: IncomingMessage[] = [];
  for (const item of raw as unknown[]) {
    if (!item || typeof item !== 'object') {
      return 'Each message must be an object.';
    }
    const candidate = item as Record<string, unknown>;
    const role = candidate.role;
    if (role !== 'user' && role !== 'assistant') {
      return 'Message role must be "user" or "assistant".';
    }
    const content = typeof candidate.content === 'string' ? candidate.content.trim() : '';
    if (content.length > MAX_TEXT_LENGTH) {
      return `Message content exceeds ${MAX_TEXT_LENGTH} characters.`;
    }

    const attachments: IncomingAttachment[] = [];
    if (candidate.attachments !== undefined) {
      if (!Array.isArray(candidate.attachments)) {
        return 'Message attachments must be an array.';
      }
      if (candidate.attachments.length > MAX_ATTACHMENTS_PER_MESSAGE) {
        return `Too many attachments (max ${MAX_ATTACHMENTS_PER_MESSAGE}).`;
      }
      for (const rawAtt of candidate.attachments) {
        if (!rawAtt || typeof rawAtt !== 'object') {
          return 'Invalid attachment payload.';
        }
        const att = rawAtt as Record<string, unknown>;
        const kind = att.kind;
        const name = typeof att.name === 'string' ? att.name.slice(0, 120) : 'attachment';
        const mimeType = typeof att.mimeType === 'string' ? att.mimeType.toLowerCase().trim() : '';
        const data = typeof att.data === 'string' ? att.data : '';

        if (kind === 'image') {
          if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
            return `Unsupported image type: ${mimeType || 'unknown'}.`;
          }
          if (!data || data.length > MAX_BASE64_LENGTH) {
            return 'Image attachment is empty or exceeds the 5 MB limit.';
          }
          attachments.push({ kind: 'image', name, mimeType, data });
        } else if (kind === 'text') {
          if (data.length > MAX_TEXT_LENGTH) {
            return `Text file "${name}" exceeds the character limit.`;
          }
          attachments.push({ kind: 'text', name, mimeType: mimeType || 'text/plain', data });
        } else {
          return 'Attachment kind must be "image" or "text".';
        }
      }
    }

    if (!content && attachments.length === 0) {
      continue;
    }
    sanitized.push({ role, content, attachments: attachments.length > 0 ? attachments : undefined });
  }

  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
    return 'The last message must be a non-empty user message.';
  }
  return sanitized;
}

function buildContentBlocks(message: IncomingMessage) {
  const blocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
  > = [];

  if (message.attachments) {
    for (const att of message.attachments) {
      if (att.kind === 'image') {
        blocks.push({
          type: 'image',
          mime_type: att.mimeType,
          data: att.data,
        });
      } else if (att.kind === 'text') {
        blocks.push({
          type: 'text',
          text: `[Attached file: ${att.name}]\n${att.data}`,
        });
      }
    }
  }

  if (message.content) {
    blocks.push({ type: 'text', text: message.content });
  } else if (blocks.length > 0) {
    blocks.push({ type: 'text', text: 'Please analyze the attached file(s).' });
  }

  return blocks;
}

function formatUpstreamError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error ?? 'Unknown error');
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'API key was rejected. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached. Wait a moment and try again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'Configured Gemini model was not found. Please verify server configuration.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach VibeCheck AI right now. Please try again.',
  };
}

function writeSseEvent(res: Response, payload: Record<string, unknown>) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'vibecheck',
      model: DEFAULT_MODEL,
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validated = validateAndSanitizeMessages(body.messages);
    if (typeof validated === 'string') {
      res.status(400).json({ error: validated });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured yet. Add it in Settings > Secrets to chat live.',
      });
      return;
    }

    const rawThinking = typeof body.thinkingLevel === 'string' ? body.thinkingLevel : 'minimal';
    const thinkingLevel = ALLOWED_THINKING_LEVELS.has(rawThinking)
      ? (rawThinking as 'minimal' | 'low' | 'medium' | 'high')
      : 'minimal';

    const userName =
      typeof body.userName === 'string' ? body.userName.replace(/[\r\n<>]/g, '').slice(0, 40).trim() : '';

    const systemInstruction = userName
      ? `${SYSTEM_INSTRUCTION} The user's name is ${userName}; use it naturally only when appropriate.`
      : SYSTEM_INSTRUCTION;

    const latestMessage = validated[validated.length - 1];
    const hasHistory = validated.length > 1;
    const latestBlocks = buildContentBlocks(latestMessage);

    const inputPayload = hasHistory
      ? validated.map((msg) =>
          msg.role === 'user'
            ? { type: 'user_input' as const, content: buildContentBlocks(msg) }
            : { type: 'model_output' as const, content: [{ type: 'text' as const, text: msg.content }] },
        )
      : latestBlocks.length === 1 && latestBlocks[0].type === 'text'
        ? latestBlocks[0].text
        : latestBlocks;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(': connected\n\n');

    let clientDisconnected = false;
    const keepalive = setInterval(() => {
      if (!clientDisconnected) {
        res.write(': keepalive\n\n');
      }
    }, 10000);

    req.on('close', () => {
      clientDisconnected = true;
      clearInterval(keepalive);
    });

    try {
      const stream = await ai.interactions.create({
        model: DEFAULT_MODEL,
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        stream: true,
        store: false,
      });

      let emittedText = false;
      for await (const event of stream) {
        if (clientDisconnected) {
          break;
        }
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          emittedText = true;
          writeSseEvent(res, { type: 'delta', text: event.delta.text });
        }
      }

      if (!clientDisconnected) {
        if (!emittedText) {
          writeSseEvent(res, {
            type: 'error',
            message: 'The model returned an empty response. Please try rephrasing your prompt.',
          });
        } else {
          writeSseEvent(res, { type: 'done' });
        }
        res.end();
      }
    } catch (error) {
      console.error('[VibeCheck /api/chat]', error);
      if (!clientDisconnected) {
        const formatted = formatUpstreamError(error);
        writeSseEvent(res, { type: 'error', status: formatted.status, message: formatted.message });
        res.end();
      }
    } finally {
      clearInterval(keepalive);
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VibeCheck server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VibeCheck server:', err);
  process.exit(1);
});
