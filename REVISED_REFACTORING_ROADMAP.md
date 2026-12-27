# CineTrekker — Revised Refactoring Roadmap

**Date:** 2026-11-25  
**Revision Basis:** Second-pass verification (`AUDIT_VERIFICATION_REPORT.md`, `SAFE_CLEANUP_APPROVAL_LIST.md`, `DATABASE_MIGRATION_RECONCILIATION.md`).

---

## Category A — Safe Code-Only Changes (No DB or Prod Config Needed)

| ID | Task | Exact Files | Expected Behavior | Regression Risk & Mitigations | Verification Commands | Rollback |
|---|---|---|---|---|---|---|
| **A1** | **Consolidate `api/user/followed.js` into `api/follow.ts`** | `api/follow.ts`, `api/user/followed.js` (remove), `vercel.json` (add rewrite `/api/user/followed` → `/api/follow`) | `GET /api/user/followed?user_id=...` returns identical `200 { ok, count, data }`; function count drops `12/12` → `11/12`. | **Low.** Preserve `"user-followed"` rate-limit scope for `GET`. | `npm run test:security`, `npm run build` | `git revert <sha>` |
| **A2** | **Extract shared `requireAuthenticatedUser` guard** | `api/_lib/requestSecurity.js`, `api/follow.ts`, `api/notifications.js`, `api/recommend.js` | Identical `401`/`403`/`429` JSON and security logging without duplicated boilerplate. | **Low.** Keep per-endpoint `scope` strings intact. | `npm run test:security`, `node --experimental-strip-types --test tests/notification-worker-runtime.test.mjs` | `git revert <sha>` |
| **A3** | **Enable `api/` type-checking & ESLint unused-vars** | `tsconfig.json`, `tsconfig.api.json`, `eslint.config.js` | `api/` `.ts`/`.js` files are type-checked and linted; dead vars flagged. | **Low–Med.** Fix any newly surfaced unused-var warnings in same PR. | `npm run lint`, `npm run type-check` | `git revert <sha>` |
| **A4** | **Defer Zod import in `Profile.tsx` & `Settings.tsx`** | `src/pages/Profile.tsx`, `src/pages/Settings.tsx` | `validateDisplayName`, `sanitizeBio`, etc. loaded dynamically inside submit handlers; smaller route initial chunk. | **Low.** Ensure `tests/profile-privacy-control.test.mjs` & `tests/user-experience-remediations.test.mjs` pass. | `npm run test:unit`, `npm run build` | `git revert <sha>` |
| **A5** | **Wire 4 unwired `.test.mjs` files into `test:unit`** | `package.json`, `tests/{edge-meta-shell,site-name-structured-data,suggested-people-watched,validation}.test.mjs` | All 4 regression tests run on every `npm run test:unit`. | **None** (verify all 4 pass first). | `npm run test:unit` | `git revert <sha>` |
| **A6** | **Remove confirmed-safe dead files & unused direct deps** | 22 dead files + 16 unused `ui/*` files (`SAFE_CLEANUP_APPROVAL_LIST.md` §1); remove `@sentry/{node,react}`, `html-to-image`, `input-otp`, `react-resizable-panels`, redundant `playwright`, 7 unused `@radix-ui/*` (**retain** `lodash`, `picomatch`, `scheduler`, `@radix-ui/react-collapsible`) | Smaller `package.json`, cleaner `src/`, identical runtime & bundle behavior. | **Low.** Update `tests/watchlist-premium-hierarchy.test.mjs` if removing `WatchlistStats.tsx`; update `verify-security-config.mjs` & `catalog-caching-and-fonts.test.mjs` before removing `_headers`. | `npm ci`, `npm run test:ci`, `npm run test:unit`, `npm run build` | `git revert <sha>` |
| **A7** | **Incremental decomposition of oversized pages** (`Profile.tsx` → `Details.tsx` → `Search.tsx` → `Settings.tsx` → `Calendar.tsx`) | `src/pages/*.tsx`, `src/components/{profile,details,search,settings,calendar}/*`, plus updating the **12 source-reading `tests/*.test.mjs` files** | Thin route orchestrators (<400 lines) with isolated domain sections and hooks; zero UI/state regression. | **Medium** due to 12 regex-based tests reading page `.tsx` files directly. Extract 1 page per PR and update its corresponding test assertions. | `npm run test:ci`, `npm run test:unit`, `npm run test:smoke`, `npm run test:e2e:visual:chromium` | `git revert <sha>` |
| **A8** | **Archive historical audit docs** | `docs/archive/*`, root audit `.md` reports | Canonical docs only in `docs/` root. | **None.** | `git status` | `git revert <sha>` |

---

## Category B — Changes Requiring Production Configuration (Vercel / Supabase Dashboards)

| ID | Task | Exact Target | Expected Behavior | Verification |
|---|---|---|---|---|
| **B1** | **Vercel Preview Env Parity** | Vercel Dashboard → `cinetrekker` → Environment Variables | Add `Preview` target to `SUPABASE_SERVICE_ROLE_KEY`, `TMDB_API_KEY`, `OPENAI_API_KEY`, `OMDB_API_KEY`. | Open a PR preview and verify `/api/health` returns `200`. |
| **B2** | **Enable Supabase Leaked Password Protection** | Supabase Dashboard → Auth → Providers → Email | Rejects compromised passwords on signup/password change (requires plan support). | Check `get_advisors("security")` (`auth_leaked_password_protection` clears). |

---

## Category C — Changes Requiring Database Migration (Separate Authorization Required)

| ID | Task | Scope & Safety Rules | Verification | Rollback |
|---|---|---|---|---|
| **C1** | **Consolidate `comment_likes`, `comments`, `user_preferences` RLS policies + `(SELECT auth.uid())`** | Exact safe consolidations documented in `DATABASE_MIGRATION_RECONCILIATION.md` §2.1–2.3. Do **not** touch `profiles` (`id` vs `user_id`) or `new_episodes_cache` without separate row/schema verification. | `get_advisors("performance")` + authenticated/anon CRUD smoke test on comments, likes, preferences. | Re-create previous policies from `DATABASE_MIGRATION_RECONCILIATION.md` §2. |
| **C2** | **Reconcile `supabase_migrations.schema_migrations`** | Run `npx supabase migration repair --status applied ...` to align local 36 files with remote history (`20261125222204` / `20261125222529`). | `npx supabase migration list --remote` shows 1:1 parity. | Re-run `migration repair --status reverted`. |
