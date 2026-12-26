# Contributing to VibeCheck

Thank you for helping improve **VibeCheck**! Follow the guide below to keep the codebase clean, fast, and reliable.

## Getting Started

1. Fork this repository and clone your fork.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`.
4. Start the local dev server:
   ```bash
   npm run dev
   ```

## Development Standards

- **TypeScript:** Keep strict, clean types with no unused imports or implicit `any` on public interfaces.
- **UI & Accessibility:** Every interactive control needs a visible label or unique `aria-label`, minimum `44×44px` mobile hit target, and keyboard focus styling.
- **No Raw HTML Injection:** Extend `src/utils/chatHelpers.ts` when adding Markdown syntax rather than using `dangerouslySetInnerHTML`.
- **Keep Logic Testable:** Place pure validation, parsing, and formatting logic in `src/utils/` and accompany changes with `node:test` cases.

## Before Submitting a Pull Request

Run all three checks locally:

```bash
npm test
npm run lint
npm run build
```

Include a concise description of your change and screenshots for any visual updates (both desktop `1440×900` and mobile `390×844`).
