# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in VibeCheck, please report it privately via a GitHub Security Advisory (preferred) rather than opening a public issue. Include reproduction steps and affected versions so the issue can be verified and patched quickly.

## Built-In Safeguards

- **Server-Side API Key Isolation:** `GEMINI_API_KEY` is accessed strictly via `process.env` inside `server.ts` and never exposed to client bundles.
- **Stateless Requests:** Model calls use `store: false` so user conversations are not retained server-side.
- **Input Validation:** The `/api/chat` endpoint validates message roles, array bounds, character lengths, image MIME types, and base64 payload sizes before forwarding to Gemini.
- **Safe Rendering:** User prompts and AI Markdown replies are parsed into React elements with no `dangerouslySetInnerHTML`, and links are restricted to `http:` and `https:` schemes.
- **Minimal Headers:** Express disables `x-powered-by`.
