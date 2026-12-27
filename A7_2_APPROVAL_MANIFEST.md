# A7-2 — Approval Manifest

**Target Baseline (`origin/main`):** `724d3cf59120ffe7a192960e164fe64990906492`  
**Status:** Proposed (Awaiting Independent Review & Explicit Implementation Authorization)

---

## 1. Exact Proposed File Changes (4 files)

1. **`api/feedback.js`**
   - Add `import { parseBody } from './_lib/http.js';`
   - Remove duplicate local `function parseBody(req)` (lines 16–27).
   - **Behavioral impact:** None (identical implementation).

2. **`api/edge-meta.js`**
   - Line 366: Remove unused `const year = releaseDate ? new Date(releaseDate).getFullYear() : "";` in `buildMovieMeta`.
   - Line 476: Remove unused `const year = releaseDate ? new Date(releaseDate).getFullYear() : "";` in `buildTVMeta`.
   - Line 696: Change `const { mediaType, id, slug } = parsed;` to `const { mediaType, id } = parsed;`.
   - **Behavioral impact:** None.

3. **`api/recommend.js`**
   - Line 75: Change `catch (err) {` to `catch (_err) {` in `mapConcurrently`.
   - **Behavioral impact:** None.

4. **`tests/security-api.test.mjs`** (or unit test file)
   - Add regression test cases for `parseBody` (`api/_lib/http.js`) and/or `feedbackHandler` with stringified JSON, malformed JSON, and missing body inputs.

---

## 2. Recommended Atomic Commit Structure (On a New Branch off `origin/main`)

1. **Commit 1:** `refactor(api): reuse shared parseBody helper in feedback endpoint` (`api/feedback.js` + `parseBody` regression test)
2. **Commit 2:** `chore(lint): resolve unused variable warnings in api endpoints` (`api/edge-meta.js`, `api/recommend.js`)

---

## 3. Required Verification After Implementation

- `npm run test:ci` (`lint` = 0 errors & 0 warnings, `type-check`, `test:security`, `test:privacy`, `test:professionalization`, `i18n:verify`)
- `npm run test:unit`
- `npm run build` (`check:bundle`)
- `npm run test:smoke`

---

## 4. Explicit Exclusions

- No changes to `new_episodes_cache` RLS, Supabase migrations/schemas/Edge Functions, or Vercel/Supabase env vars.
- No A7-3 (`Profile.tsx` / `Details.tsx` decomposition) or Batch 4 (`_headers`, `scripts/`, `tests/catalog-caching-and-fonts.test.mjs`) changes.
- No dependency or `package-lock.json` changes.
- Preserve `src/pages/profile.utils.ts`, `_headers`, all untracked `.md` reports, and all 5 Git stashes.
