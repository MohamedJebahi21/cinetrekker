# A7-2 — API Quality & Duplication Audit Report

**Repository:** `MohamedJebahi21/cinetrekker`  
**Target Baseline (`origin/main`):** `724d3cf59120ffe7a192960e164fe64990906492`  
**Audit Date:** 2026-11-26  
**Audit Mode:** Strictly Read-Only  
**Verdict:** **`A7-2 AUDIT COMPLETE — READY FOR INDEPENDENT REVIEW`**

---

## 1. Repository Baseline & Branch Discrepancy Note

- **Local Branch / `HEAD`:** `cleanup/a7-1-dead-code` @ `c86bfd95dc473169d37cb32f30407e5eb32dc907`
- **`origin/main`:** `724d3cf59120ffe7a192960e164fe64990906492` (PR #79 merge commit)
- **Tree Equivalence Check:** `git diff --stat HEAD origin/main` returned empty (`0` differences); local source files are 100% identical to `origin/main` (`724d3cf59120ffe7a192960e164fe64990906492`). Per read-only rules, no branch checkout, reset, or rebase was performed.
- **Preservation:** All 32 untracked `.md` reports + `src/pages/profile.utils.ts` and all 5 Git stashes (`stash@{0}`–`stash@{4}`) remain intact.

---

## 2. Executive Findings

1. **Request-Body Parsing Duplication (`api/feedback.js` vs `api/_lib/http.js`):**
   - `api/feedback.js` (lines 16–27) defines a local `parseBody(req)` helper that is semantically identical to the exported `parseBody(req)` helper in `api/_lib/http.js` (lines 5–21).
   - Four other API endpoints (`api/client-errors.js`, `api/notifications.js`, `api/follow.ts`, `api/recommend.js`) already import `parseBody` from `./_lib/http.js`.
   - Consolidating `api/feedback.js` to import `{ parseBody } from "./_lib/http.js"` is completely behavior-preserving.
2. **ESLint `no-unused-vars` Warnings (`api/edge-meta.js` & `api/recommend.js`):**
   - `eslint .` (and targeted `npx eslint api/edge-meta.js api/recommend.js api/feedback.js api/_lib/http.js`) reports exactly **4 warnings, 0 errors**:
     - `api/edge-meta.js:366:9` — `year` in `buildMovieMeta`
     - `api/edge-meta.js:476:9` — `year` in `buildTVMeta`
     - `api/edge-meta.js:696:26` — `slug` destructured from `parseContentPath(pathname)` in `handler`
     - `api/recommend.js:75:16` — `err` in `catch (err)` inside `mapConcurrently`
   - All 4 are genuinely unused and safe to fix without changing runtime behavior.

---

## 3. Broader API Regression Review (Within A7-2 Scope)

- **Request Security & Rate Limiting:** `api/feedback.js` calls `enforceRequestSecurity(req, res, 'feedback')` (line 57) before `parseBody(req)` (line 65) and passes `body` to `verifyBotProtection(req, body, "feedback")` (line 70). Since `api/_lib/http.js`'s `parseBody` has identical input/output behavior, neither security enforcement, honeypot checks, nor rate limiting is affected.
- **API TypeScript Configuration (`tsconfig.api.json`):** Includes `api/**/*.ts` and `api/**/*.js` with `allowJs: true` and `strict: true`. `npm run type-check` passes cleanly (`exit 0`).
- **Existing Test Coverage:**
  - `npm run test:security` (`tests/security-api.test.mjs`): `21/21` passed, including `feedback` (GET availability, POST honeypot, POST rate limit) and `recommend` (unauthenticated rejection, per-user rate limit).
  - `tests/edge-meta-shell.test.mjs`, `tests/homepage-brand-title.test.mjs`, `tests/movie-tracker-landing.test.mjs`: cover `api/edge-meta.js`.
  - **Gap Identified:** `tests/security-api.test.mjs` exercises `feedbackHandler` with object `body` payloads, not stringified JSON or malformed JSON `req.body` inputs. Adding unit coverage for `parseBody` (and/or `feedbackHandler` string/malformed JSON body handling) is recommended.
- **Required CI Gates Post-Implementation:** `npm run test:ci` (`lint`, `type-check`, `test:security`, `test:privacy`, `test:professionalization`, `i18n:verify`), `npm run test:unit`, `npm run build` (`check:bundle`), and `npm run test:smoke`.

---

## 4. Explicit Exclusions Confirmed

- `new_episodes_cache` RLS remains untouched and outside A7-2 scope.
- No source files, dependencies, lockfiles, Supabase migrations/schemas/Edge Functions, or Vercel/Supabase configs were modified.

---

## 5. Final Verdict

**`A7-2 AUDIT COMPLETE — READY FOR INDEPENDENT REVIEW`**
