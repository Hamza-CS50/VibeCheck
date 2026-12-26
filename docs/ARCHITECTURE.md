# Architecture

This document explains how **VibeCheck** is structured, how data flows from user input to streamed AI output, and the key design trade-offs.

## High-Level Design

VibeCheck uses a clean **single-server full-stack architecture**:

- **Client (`src/`)**: React 19 SPA styled with Tailwind CSS v4. Handles UI state, dual-aurora transitions, multimodal file preparation, Web Speech API dictation/synthesis, safe Markdown rendering, and `localStorage` persistence.
- **Server (`server.ts`)**: Express server that serves Vite middleware in development (`NODE_ENV !== 'production'`), serves static `dist/` assets in production, and exposes `/api/health` and `/api/chat`.
- **AI Layer (`@google/genai`)**: Server-side Interactions API (`ai.interactions.create`) configured with `model: 'gemini-helium'`, `stream: true`, and `store: false`.

## Streaming Flow

```mermaid
sequenceDiagram
    participant C as React Client
    participant S as Express (/api/chat)
    participant G as Gemini Interactions API

    C->>S: POST /api/chat { messages, userName, thinkingLevel }
    S->>S: Validate roles, lengths, MIME types, sizes
    S-->>C: 200 text/event-stream + ": connected"
    loop While waiting / streaming
        S-->>C: ": keepalive" (every 10s if idle)
        S->>G: interactions.create({ stream: true, store: false })
        G-->>S: step.delta (text chunk)
        S-->>C: data: {"type":"delta","text":"..."}
    end
    S-->>C: data: {"type":"done"}
    C->>C: Persist finalized conversation to localStorage
```

## Key Design Decisions

### 1. Stateless Multi-Turn Replay (`store: false`)
Every `/api/chat` call sends the active conversation's sanitized turns to the backend and passes `store: false` to Gemini. This keeps conversations private to the user's browser while avoiding server-side session expiration edge cases.

### 2. Dual-Layer GPU Aurora Crossfade
Rather than animating CSS gradients on every frame (which triggers expensive repaints), `App.tsx` stacks two static gradient layers (`.vc-aurora-home` and `.vc-aurora-chat`) and transitions only `opacity` via the compositor over `700ms cubic-bezier(0.16, 1, 0.3, 1)`.

### 3. Safe AST Markdown Renderer
AI responses are parsed in pure TypeScript (`parseMarkdownBlocks` and `parseInlineMarkdown` in `src/utils/chatHelpers.ts`) into typed data nodes and rendered directly as React elements—eliminating raw HTML injection risks and enabling per-block copy buttons on fenced code blocks.

### 4. Local-First Persistence
Conversations and user profile preferences (display name, optional custom avatar data URL, response depth) persist in `localStorage` under versioned keys (`vibecheck_conversations_v1`, `vibecheck_profile_v1`). Oversized image preview strings are automatically pruned before serialization to stay within browser storage quotas.
