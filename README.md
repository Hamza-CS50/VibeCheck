<div align="center">

# VibeCheck

**An ambient, OLED-dark AI companion crafted for speed, clarity, and effortless conversation.**

[![React 19](https://img.shields.io/badge/React-19-18181b?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.x-18181b?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-18181b?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com)
[![Gemini API](https://img.shields.io/badge/Gemini-Interactions_API-18181b?style=for-the-badge&logo=googlegemini&logoColor=C084FC)](https://ai.google.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-18181b?style=for-the-badge)](./LICENSE)

<br />

[Features](#-features) · [Screenshots](#-screenshots) · [Architecture](#-architecture) · [Quick Start](#-quick-start) · [API Reference](./docs/API.md) · [Contributing](./CONTRIBUTING.md)

</div>

---

## Overview

**VibeCheck** is a full-stack AI chat web application built around a pure OLED-black canvas and living ambient aurora gradients. Opening on a calm **violet-orchid** welcome surface, VibeCheck smoothly crossfades into a focused **cobalt-blue** atmosphere the moment a conversation begins.

Every interaction is engineered to feel instantaneous, tactile, and uncluttered—from asymmetric quick-action prompts and multimodal image/file uploads to hands-free voice dictation, Markdown code blocks with one-click copy, and local conversation persistence.

---

## Screenshots

### Mobile Experience (`390 × 844`)

<p align="center">
  <img src="./docs/screenshots/home-mobile.png" alt="VibeCheck mobile home screen with violet aurora gradient" width="300" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./docs/screenshots/chat-mobile.png" alt="VibeCheck mobile chat screen with cobalt blue aurora gradient" width="300" />
</p>

<p align="center">
  <em>Home Screen — Violet Aurora & Quick Actions</em>
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <em>Active Conversation — Cobalt Aurora & Streaming Thread</em>
</p>

### Desktop Experience (`1440 × 900`)

<p align="center">
  <img src="./docs/screenshots/home-desktop.png" alt="VibeCheck desktop home screen" width="48%" />
  &nbsp;&nbsp;
  <img src="./docs/screenshots/chat-desktop.png" alt="VibeCheck desktop chat screen" width="48%" />
</p>

---

## Features

| Category | Capability |
| :--- | :--- |
| **Ambient Visual System** | Pure `#000000` OLED base with a live, drifting GPU-composited violet-to-cobalt `AuroraCanvas` (zero heavy blur filters), subtle anti-banding grain, `Outfit` + `DM Sans` typography, and `prefers-reduced-motion` support. |
| **Real-Time AI Streaming** | Powered server-side by `@google/genai` (`ai.interactions.create`) via Server-Sent Events (SSE) with keepalive heartbeats and instant stop/abort controls. |
| **Multimodal Input** | Attach PNG/JPEG/WebP/GIF images, camera captures, or text/code files (`.txt`, `.md`, `.csv`, `.json`, `.ts`, `.js`, `.py`, etc.) with MIME and size validation. |
| **Voice Dictation & TTS** | Built-in Web Speech API microphone dictation for hands-free prompting and optional read-aloud synthesis on any response. |
| **Response Actions** | Like/dislike feedback persisted locally, inline prompt edit-and-resend, one-click regenerate, copy response, copy fenced code blocks, and turn deletion. |
| **Conversation History** | Slide-out drawer with instant search, multi-chat switching, delete controls, Markdown transcript export (`.md`), and a one-click sample thread (`?demo=1`). |
| **Personalization** | Customize your display name, upload or reset a circular avatar photo, and tune response depth (`Instant`, `Balanced`, `Deep`). |
| **Zero-XSS Markdown** | Custom pure-TypeScript Markdown AST renderer with strict `http:`/`https:` URL filtering and zero raw HTML injection. |

---

## Architecture

```mermaid
flowchart LR
    U[Browser Client<br/>React 19 + Tailwind v4] -->|POST /api/chat<br/>SSE stream| S[Express Server<br/>server.ts]
    U <-->|Conversations & Profile| L[(localStorage)]
    S -->|ai.interactions.create<br/>store: false| G[Gemini API<br/>gemini-helium]
    G -->|step.delta text chunks| S
    S -->|SSE data events + keepalive| U
```

For detailed module boundaries, streaming protocol diagrams, and security boundaries, see **[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)**.

---

## Quick Start

### Prerequisites

- **Node.js** `22+`
- **npm** `10+`
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone & Install

```bash
git clone https://github.com/<your-username>/vibecheck.git
cd vibecheck
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and add your Gemini API key:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key_here"
PORT=3000
```

> **Note:** Your API key is read exclusively by the Express backend (`server.ts`) and never bundled or sent to the browser.

### 3. Run in Development

```bash
npm run dev
```

Open **`http://localhost:3000`** in your browser. To jump straight into the sample conversation view, visit **`http://localhost:3000/?demo=1`**.

### 4. Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

---

## Scripts & Quality Checks

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite full-stack dev server on port `3000`. |
| `npm run build` | Builds the optimized client bundle into `dist/`. |
| `npm start` | Starts the production server via `node server.ts`. |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`). |
| `npm test` | Executes the `node:test` unit test suite via `tsx`. |
| `npm run clean` | Removes build artifacts (`dist/`). |

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Enter` | Send prompt |
| `Shift + Enter` | Insert newline (Home composer) |
| `Ctrl / Cmd + K` | Toggle conversations drawer |
| `Escape` | Close drawer or profile modal |

---

## Project Structure

```text
vibecheck/
├── docs/
│   ├── API.md                  # REST & SSE endpoint specifications
│   ├── ARCHITECTURE.md         # System design & streaming flow
│   └── screenshots/            # Real desktop & mobile app captures
├── src/
│   ├── components/
│   │   ├── ChatView.tsx        # Active cobalt chat thread & pill composer
│   │   ├── HistoryDrawer.tsx   # Slide-out chat history, search & export
│   │   ├── HomeView.tsx        # Violet greeting, bento cards & composer
│   │   ├── MarkdownMessage.tsx # Safe AST Markdown renderer + code copy
│   │   ├── ProfileModal.tsx    # Display name, avatar & response depth
│   │   ├── UserAvatar.tsx      # Circular monogram / custom photo avatar
│   │   └── VibeCheckMark.tsx   # Faceted isometric cube brand mark
│   ├── types/
│   │   └── chat.ts             # Shared TypeScript interfaces
│   ├── utils/
│   │   ├── chatHelpers.ts      # Pure validation, AST & export logic
│   │   ├── chatHelpers.test.ts # node:test unit tests
│   │   └── storage.ts          # Safe localStorage persistence
│   ├── App.tsx                 # Dual-aurora shell & SSE orchestration
│   ├── index.css               # Tailwind v4 theme & aurora gradients
│   └── main.tsx                # Application entry point
├── server.ts                   # Express + Vite + Gemini streaming API
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
└── SECURITY.md
```

---

## Security Highlights

- **Server-Side Key Isolation:** `GEMINI_API_KEY` stays strictly in `process.env` on the Express server.
- **Zero-HTML Markdown Rendering:** Responses are tokenized into a typed React AST instead of `dangerouslySetInnerHTML`.
- **Safe URL & Attachment Validation:** Only `http:` / `https:` links render as anchors; uploaded images and text files enforce MIME allowlists and byte caps on both client and server.
- **Stateless AI Requests:** Uses `store: false` on Gemini Interactions API calls so prompts are not persisted server-side.

See **[`SECURITY.md`](./SECURITY.md)** for full details and reporting instructions.

---

## Roadmap

- [ ] Optional cloud sync across devices (opt-in account storage)
- [ ] Keyboard-navigable prompt templates library
- [ ] Custom aurora theme presets (Violet/Cobalt, Obsidian/Emerald, Sunset/Plum)
- [ ] Progressive Web App (PWA) installability & offline shell

---

## Contributing & License

Contributions are welcome! Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md) before opening a pull request.

Released under the **[MIT License](./LICENSE)**.
