# A7-2 — Request-Body Parser Side-by-Side Analysis

**Target Files:** `api/_lib/http.js` (lines 5–21) and `api/feedback.js` (lines 16–27)

---

## 1. Side-by-Side Implementation Comparison

| Dimension | `api/_lib/http.js` (`L5-L21`) | `api/feedback.js` (`L16-L27`) | Equivalent? |
| :--- | :--- | :--- | :--- |
| Guard on non-object `req` | `if (!req \|\| typeof req !== "object") return {};` | `if (!req \|\| typeof req !== 'object') return {};` | Yes (identical) |
| Pre-parsed object `req.body` | `if (req.body && typeof req.body === "object") return req.body;` | `if (req.body && typeof req.body === 'object') return req.body;` | Yes (identical) |
| String `req.body` | `if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }` | `if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }` | Yes (identical) |
| Fallback (`undefined`, `null`, number, boolean) | `return {};` | `return {};` | Yes (identical) |
| Stream consumption | Does **not** read raw `IncomingMessage` stream; relies on Vercel pre-parsed `req.body` | Does **not** read raw `IncomingMessage` stream; relies on Vercel pre-parsed `req.body` | Yes (identical) |
| Malformed JSON handling | Returns `{}` synchronously | Returns `{}` synchronously | Yes (identical) |
| Empty / missing body | Returns `{}` synchronously | Returns `{}` synchronously | Yes (identical) |
| Body-size limits / Content-Type | Delegated to Vercel runtime (`req.body`) | Delegated to Vercel runtime (`req.body`) | Yes (identical) |

---

## 2. Existing Callers of `api/_lib/http.js` `parseBody`

1. `api/client-errors.js:35` — `const body = parseBody(req);`
2. `api/notifications.js:124` — `const body = parseBody(req);`
3. `api/follow.ts:106` — `const payload = parseBody(req);`
4. `api/recommend.js:100` — `const body = parseBody(req);`

All 4 callers use `{ json, parseBody } from "./_lib/http.js"`.

---

## 3. Compatibility & Behavioral Impact

- Consolidating `api/feedback.js` to remove its local `function parseBody(req)` (lines 16–27) and add `import { parseBody } from './_lib/http.js';` introduces **zero behavioral change**.
- `api/feedback.js` line 65 (`const body = parseBody(req);`) continues to receive `{}` on missing/malformed bodies, an object on parsed JSON, and passes `body` cleanly to `verifyBotProtection(req, body, "feedback")` (line 70).
- No response format changes are needed (keeping `res.status(...).json(...)` in `api/feedback.js` keeps the diff minimal).

---

## 4. Recommended Regression Tests

Add unit tests covering `parseBody` in `api/_lib/http.js` (or `feedbackHandler` in `tests/security-api.test.mjs`) for:
1. Object `req.body` passthrough.
2. Valid JSON string `req.body` parsing.
3. Malformed JSON string `req.body` returning `{}` safely without throwing.
4. Missing/`null`/`undefined` `req` or `req.body` returning `{}`.
