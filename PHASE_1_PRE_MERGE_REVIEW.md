# Phase 1 Pre-Merge Review — `refactor/phase1-api-tooling`

**Review Date:** 2026-11-26  
**Reviewer Mode:** Strictly Read-Only Independent Verification  
**Branch Under Review:** `refactor/phase1-api-tooling` (5 commits ahead of `main` @ `1f5a66a00c2180e33eee3b7b35ea8ee39ec61113`)  
**Commits:** `8942f37`, `2f73f84`, `e8c4f73`, `fffbd92`, `50f3467`

---

## Overall Verdict: **APPROVE**

All 5 Phase 1 commits (`A1`–`A5`) are clean, minimal, well-scoped, and pass all CI, security, privacy, unit, bundle-budget, and dependency-audit gates. **The branch is safe to merge into `main`**, with zero Critical, High, or Medium blockers.

---

## 1. Git Integrity Verification
- **Current Branch:** `refactor/phase1-api-tooling`
- **Base (`main`):** Unchanged at `1f5a66a00c2180e33eee3b7b35ea8ee39ec61113`
- **Commit Sequence (`main..HEAD`):**
  1. `8942f37` — `refactor(api): consolidate GET /api/user/followed into api/follow` (A1)
  2. `2f73f84` — `refactor(api): extract shared requireAuthenticatedUser guard` (A2)
  3. `e8c4f73` — `chore(ci): enable ESLint and TypeScript checking for api/ files` (A3)
  4. `fffbd92` — `test: wire 4 existing regression tests into test:unit` (A5)
  5. `50f3467` — `perf(profile): defer zod validation import until profile save` (A4)
- **Working Tree & Stashes:** Zero modified tracked files; all 16 untracked `.md` audit/verification reports, `src/pages/profile.utils.ts`, and all 5 git stashes (`stash@{0}`–`stash@{4}`) remain intact. No unrelated or secret-bearing changes found.

---

## 2. Findings by Severity

### Low / Informational Findings (Non-Blocking)
1. **[Low] A1 — Uncovered Test Paths for Consolidated `GET /api/follow` (`api/follow.ts:55-104`, `vercel.json:24-27`):**
   - `tests/security-api.test.mjs:742-768` verifies missing `user_id` (`400`) and mismatched `user_id` (`403`), but does **not** exercise: (a) invalid non-UUID `user_id` (`400 "user_id must be a valid UUID."`), (b) `200 { ok: true, count, data }` happy path with mocked Supabase rows, or (c) live Vercel rewrite query-string forwarding (`/api/user/followed?user_id=...` → `/api/follow`).
   - *Contract Verification:* Line-by-line comparison against `main:api/user/followed.js` confirms identical HTTP method allowance (`GET` added alongside `POST`/`DELETE`), `scope = "user-followed"`, `UUID_REGEX`, `400`/`403`/`500` error messages, `auth_user_id_mismatch` security event, and `{ ok: true, count, data }` payload.
2. **[Informational] A3 — JavaScript Files in `api/` Are ESLint-Checked, Not `tsc --checkJs`-Checked (`tsconfig.api.json:9-16`, `eslint.config.js:32-46`):**
   - `tsc -p tsconfig.api.json --noEmit` performs **full semantic + compilation type-checking** on all `api/**/*.ts` files (`follow.ts`, `enrichment.ts`, `_lib/rateLimitMiddleware.ts`, `_lib/types.ts`, `_lib/metadata/*.ts`) and resolves their imports into `api/**/*.js`, with `allowJs: true` and `checkJs` omitted/false. **JavaScript files in `api/` are not semantically type-checked by TypeScript.**
   - `eslint .` now analyzes **all `api/**/*.js` files** (`js.configs.recommended`, `globals.node`, `no-unused-vars: warn`).
   - **4 Remaining Lint Warnings (All Benign / Informational):**
     - `api/edge-meta.js:366` (`year` assigned, unused), `api/edge-meta.js:476` (`year` assigned, unused), `api/edge-meta.js:696` (`slug` destructured, unused) — leftover local variables in metadata builders; no runtime impact.
     - `api/recommend.js:75` (`catch (err)` unused) — intentionally swallows per-title TMDB lookup failure inside `mapConcurrently`; renaming to `catch` or `_err` clears the warning.
3. **[Informational] A4 — Validation Deferral & Chunk Measurement (`src/pages/Profile.tsx:41-42,634-636`):**
   - `const { validateDisplayName, sanitizeBio } = await import("@/lib/validation");` executes inside the `async` profile save handler (`Profile.tsx:635`) directly before `validateDisplayName(displayName)`, `sanitizeBio(bio)`, `persistGuestProfile(...)`, and the Supabase update.
   - From the user's perspective, validation remains atomic and synchronous with the save action; invalid input throws/is sanitized before any persistence occurs.
   - Built chunk inspection confirms `Profile-DIKKeCGj.js` (`92.94 kB` / `21.96 kB` gzip) does **not** statically import `vendor-validation-DiHBSUCE.js` (`84.02 kB` / `23.95 kB` gzip), deferring `84.02 kB` (`23.95 kB` gzip) until profile save. Initial preload graph remains reproducible at `1123.1 KiB`.

---

## 3. A2 & A5 Verification Summary
- **A2 (`api/_lib/requestSecurity.js:309-335`, `api/follow.ts:50-53`, `api/notifications.js:28-36`, `api/recommend.js:95-98`):**
  - Execution order (`enforceRequestSecurity` → `authenticateRequest` → `enforceAuthenticatedRequestSecurity`), status codes (`401`/`403`/`429`), response payloads, and `reportSecurityEvent` calls are 100% identical to the pre-refactor inline blocks.
- **A5 (`package.json:64`):**
  - `edge-meta-shell.test.mjs`, `site-name-structured-data.test.mjs`, `suggested-people-watched.test.mjs`, and `validation.test.mjs` each appear **once** in `test:unit`, are executed (not skipped), and expand `test:unit` from `160` → `167` passing tests.

---

## 4. Independent Verification Command Results

| Command | Result | Details |
|---|---|---|
| `npm run test:ci` | **Passed (`0`)** | `eslint .` (`0` errors, `4` warnings), `tsc --noEmit && tsc -p tsconfig.api.json --noEmit`, `test:security` (`21/21`), `test:privacy` (`5/5`), `test:professionalization` (`7/7`), `i18n:verify` |
| `npm run test:unit` | **Passed (`0`)** | `167/167` passed, `0` failed, `0` skipped |
| `npm run build` | **Passed (`0`)** | Built in `1.62s`; `check:bundle` `1123.1 KiB` total preload graph |
| `npm audit --omit=dev` | **Passed (`0`)** | `0` vulnerabilities |

---

## 5. Merge Readiness
- **Safe to merge into `main`?** **Yes.**
- **Conditions before merge:** None blocking. Post-merge, verify `GET /api/user/followed` on the live Vercel deployment (`https://cinetrekker.vercel.app`) to confirm rewrite query-string preservation in production.
