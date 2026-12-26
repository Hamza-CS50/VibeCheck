# Changelog

All notable changes to **VibeCheck** are documented in this file.

## [1.0.0] — 2026-12-26

### Added
- Ambient OLED-dark interface with GPU-composited violet (Home) and cobalt-blue (Active Chat) aurora crossfade.
- Asymmetric bento quick-action cards (`Road trip places`, `Nearest Petrol Pump`) and inline Upload / Camera / Mic toolbar.
- Full-stack Express + Vite server (`server.ts`) integrating Gemini Interactions API (`gemini-helium`) over Server-Sent Events (SSE) with keepalive heartbeats and abort support.
- Multimodal image and text/code file attachments with MIME allowlist and size validation.
- Web Speech API microphone dictation and response read-aloud synthesis.
- Slide-out conversations drawer with live search, chat switching, Markdown export (`.md`), deletion, and sample chat preview (`?demo=1`).
- Profile modal for customizing display name, circular avatar photo, and response depth (`Instant`, `Balanced`, `Deep`).
- Custom zero-XSS React Markdown renderer with copyable fenced code blocks.
- Unit test suite (`src/utils/chatHelpers.test.ts`) powered by `node:test` and `tsx`.
- Full product documentation (`README.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `LICENSE`).
