# API Reference

VibeCheck exposes two lightweight backend endpoints via `server.ts`.

## `GET /api/health`

Returns server readiness and model configuration status (never exposes secrets).

### Response (`200 OK`)

```json
{
  "ok": true,
  "service": "vibecheck",
  "model": "gemini-helium",
  "configured": true
}
```

---

## `POST /api/chat`

Streams an AI response from Gemini using Server-Sent Events (`text/event-stream`).

### Request Body

```json
{
  "messages": [
    {
      "role": "user",
      "content": "(a+b)^2=?",
      "attachments": [
        {
          "kind": "image",
          "name": "problem.png",
          "mimeType": "image/png",
          "data": "<base64-encoded-bytes>"
        }
      ]
    }
  ],
  "userName": "Ansh",
  "thinkingLevel": "minimal"
}
```

#### Field Constraints

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `messages` | `array` | Required, non-empty. Maximum `40` most recent turns forwarded. Last message must have `role: "user"`. |
| `messages[].role` | `"user" \| "assistant"` | Required. |
| `messages[].content` | `string` | Up to `16,000` characters. Optional if attachments are present. |
| `messages[].attachments` | `array` | Optional, max `4` items per message. |
| `attachments[].kind` | `"image" \| "text"` | Images allow `image/png`, `image/jpeg`, `image/webp`, `image/gif` up to `5 MB`. Text files up to `16,000` characters. |
| `userName` | `string` | Optional, stripped of control characters, max `40` characters. |
| `thinkingLevel` | `"minimal" \| "low" \| "medium" \| "high"` | Optional. Defaults to `"minimal"`. |

### Streaming Response (`200 OK`, `text/event-stream`)

Each message is formatted as a JSON SSE payload:

```text
: connected

data: {"type":"delta","text":"(a+b)^2 = a^2 + 2ab + b^2"}

data: {"type":"done"}
```

#### Event Types

| Event `type` | Payload | Description |
| :--- | :--- | :--- |
| `delta` | `{ "type": "delta", "text": string }` | Incremental text chunk from Gemini. |
| `done` | `{ "type": "done" }` | Stream completed cleanly. |
| `error` | `{ "type": "error", "status"?: number, "message": string }` | Upstream or empty-response failure forwarded safely to the client. |

Idle SSE connections receive a `: keepalive` comment every `10` seconds.

### Error Responses (Non-Streaming)

| Status | Meaning |
| :--- | :--- |
| `400` | Invalid request body, unsupported attachment MIME type, or oversized message. |
| `503` | `GEMINI_API_KEY` is not configured in the server environment. |
