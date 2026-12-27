# A7 — Independent Audit Review & Approval Manifest Verification

**Date:** 2026-11-26  
**Baseline:** `origin/main` @ `dd7b6a2f34edc543f6b1a3164e9c1040ecda70c1` (local `cleanup/a6-dead-code` @ `5a6f9ce`, `0` diff vs `origin/main`)  
**Documents Reviewed:** `A7_COMPREHENSIVE_AUDIT_REPORT.md`, `A7_CLEANUP_CANDIDATES.md`, `A7_PRIORITIZED_EXECUTION_PLAN.md`, `A7_APPROVAL_MANIFEST.md`  
**Mode:** Strictly Read-Only Review

---

## 1. Verified Findings

1. **A7-1 Dead Files (11 Files — Confirmed Safe to Remove):**
   - `api/_lib/rateLimitMiddleware.ts` (257 lines), `api/_lib/metadata/idMatcher.ts` (193), `api/_lib/metadata/normalizer.ts` (240): All live inside `api/_lib/` (not Vercel serverless endpoints), have 0 imports in `api/enrichment.ts`, `api/_lib/metadata/providers/*`, `scripts/`, `tests/`, or `tsconfig.api.json`, and are unused at runtime.
   - `src/components/PageSkeleton.tsx` (32), `src/hooks/useDailyReleases.ts` (149): Zero static, dynamic, route, or test references.
   - `src/components/ui/{navigation-menu-variants.ts,sidebar-constants.ts,sidebar-context.ts,toggle.tsx,toggle-variants.ts,separator.tsx}` (104 lines): Orphaned by Batch 2 UI primitive deletions (`navigation-menu.tsx`, `sidebar.tsx`, `toggle-group.tsx`) and unused `separator.tsx`.
2. **A7-1 Unused Direct Dependencies (2 Packages — Confirmed Safe to Remove):**
   - `npm ls @radix-ui/react-toggle @radix-ui/react-separator --depth=1` confirms **0 transitive dependents**; used solely by `ui/toggle.tsx` and `ui/separator.tsx`.
3. **A7-2 `parseBody` Reuse & Lint Warnings (Confirmed Behavior-Preserving):**
   - `api/feedback.js:16-27` `parseBody` is functionally identical to `api/_lib/http.js:5-21`.
   - `api/edge-meta.js:366,476,696` and `api/recommend.js:75` are benign unused variables.
4. **Preservation Verified:**
   - `src/pages/profile.utils.ts`, `_headers`, `scripts/verify-security-config.mjs`, `tests/catalog-caching-and-fonts.test.mjs`, all 24 `.md` reports, and all 5 Git stashes are excluded from `A7_APPROVAL_MANIFEST.md` and remain untouched.

---

## 2. Corrections, Rejected/Missing Evidence & Severity Updates

1. **Severity-Count Discrepancy Corrected:**
   - The table in `A7_COMPREHENSIVE_AUDIT_REPORT.md` §2 contains **4 Medium** (`A7-SEC-01`, `A7-SEC-02`, `A7-INF-01`, `A7-ARC-01`), **6 Low** (`A7-DC-01`, `A7-DC-02`, `A7-DC-03`, `A7-API-01`, `A7-INF-02`, `A7-QA-01`), and **1 Informational** (`A7-DOC-01`) — **11 findings total** (correcting the earlier summary count of `3 Medium, 7 Low, 1 Informational`).
2. **`new_episodes_cache` `SELECT true` Policy (Confirmed Vulnerability — Escalate to High in Separate DB Track):**
   - Local migration `supabase/migrations/20260214000001_create_new_episodes_cache.sql:2-30` defines `new_episodes_cache` as per-user (`user_id UUID PRIMARY KEY`) with owner-only `SELECT` (`auth.uid() = user_id`).
   - Live `pg_policies` contains an extra permissive policy `"Cache is viewable by all users"` (`FOR SELECT TO authenticated USING (true)`), which **overrides `"Users can read own episode cache"`** and lets any authenticated user read other users' cached episode rows. *(Note: `supabase_mcp` needed re-sign-in during this pass for `information_schema.columns`, so live column inspection was skipped; schema was verified from `20260214000001` + `20260317170000`.)*
3. **Configuration Recommendations vs Confirmed Vulnerabilities:**
   - *Confirmed security issue (DB track):* `new_episodes_cache` `"Cache is viewable by all users"` (`SELECT true`).
   - *Configuration recommendations (Dashboard track):* `A7-SEC-02` (`auth_leaked_password_protection`), `A7-INF-01` (Vercel Preview env parity).
   - *Performance/hygiene (DB track):* Duplicate permissive RLS policies on `comment_likes`, `comments`, `user_preferences` (safe 1:1 merges) and `profiles` (`id` vs `user_id` — do not merge without row verification).

---

## 3. Exact Approved & Excluded Paths (`A7_APPROVAL_MANIFEST.md`)

- **Approved for Code-Only Execution (Batches A7-1 & A7-2):**
  - *Delete (11):* `api/_lib/rateLimitMiddleware.ts`, `api/_lib/metadata/idMatcher.ts`, `api/_lib/metadata/normalizer.ts`, `src/components/PageSkeleton.tsx`, `src/hooks/useDailyReleases.ts`, `src/components/ui/navigation-menu-variants.ts`, `src/components/ui/sidebar-constants.ts`, `src/components/ui/sidebar-context.ts`, `src/components/ui/toggle.tsx`, `src/components/ui/toggle-variants.ts`, `src/components/ui/separator.tsx`.
  - *Uninstall (2):* `@radix-ui/react-toggle`, `@radix-ui/react-separator`.
  - *Edit (3):* `api/feedback.js` (`parseBody` reuse), `api/edge-meta.js` & `api/recommend.js` (4 `no-unused-vars` warnings).
- **Explicitly Excluded:** `src/pages/profile.utils.ts`, `_headers`, `scripts/verify-security-config.mjs`, `tests/catalog-caching-and-fonts.test.mjs`, all `supabase/*`, all standalone `scripts/*`, all 5 Git stashes, all untracked `.md` reports, and `A7-3` / `A8`.

---

## 4. Risks, Rollback & Recommended Execution Order
1. Sync local `main` to `origin/main` (`dd7b6a2`), create feature branch `cleanup/a7-hygiene`.
2. **A7-1a** (delete 11 dead files) → verify `test:ci`, `test:unit`, `build` → commit.
3. **A7-1b** (`npm uninstall @radix-ui/react-toggle @radix-ui/react-separator` + `npm ci`) → verify `npm ls`, `test:ci`, `test:unit`, `build`, `audit --omit=dev` → commit.
4. **A7-2** (`api/feedback.js` `parseBody` reuse + 4 lint warnings) → verify `test:ci` (0 errors, 0 warnings), `test:unit` → commit.
5. **Separate DB Authorization Track:** Drop `"Cache is viewable by all users"` on `new_episodes_cache` + consolidate `comment_likes`, `comments`, `user_preferences` RLS.
- **Rollback:** Each step is 1 atomic commit (`git revert <sha> && npm ci`).

---

## Verdict: **`APPROVED FOR A7-1 MANIFEST`**

*(And `A7-2` API hygiene is also verified safe for execution in a separate atomic commit. DB/RLS changes remain strictly gated on separate authorization.)*
