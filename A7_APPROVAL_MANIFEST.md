# A7 — Approval Manifest

**Date:** 2026-11-26  
**Baseline:** `origin/main` @ `dd7b6a2f34edc543f6b1a3164e9c1040ecda70c1`

---

## 1. Proposed Safe Code-Only Scope (Ready for Explicit Authorization)

### Group 1 — Dead Files (`git rm`, 11 files)
- `api/_lib/rateLimitMiddleware.ts`
- `api/_lib/metadata/idMatcher.ts`
- `api/_lib/metadata/normalizer.ts`
- `src/components/PageSkeleton.tsx`
- `src/hooks/useDailyReleases.ts`
- `src/components/ui/navigation-menu-variants.ts`
- `src/components/ui/sidebar-constants.ts`
- `src/components/ui/sidebar-context.ts`
- `src/components/ui/toggle.tsx`
- `src/components/ui/toggle-variants.ts`
- `src/components/ui/separator.tsx`

### Group 2 — Newly Exposed Unused Direct Dependencies (`npm uninstall`, 2 packages)
- `@radix-ui/react-toggle`
- `@radix-ui/react-separator`

### Group 3 — API Hygiene (`edit_file`, 2–3 files)
- `api/feedback.js` (reuse `./_lib/http.js` `parseBody`)
- `api/edge-meta.js` & `api/recommend.js` (clear 4 `no-unused-vars` warnings)

## 2. Explicitly Excluded Paths & Operations
- `src/pages/profile.utils.ts`, all 5 Git stashes, and all untracked audit `.md` reports.
- `_headers`, `scripts/verify-security-config.mjs`, `tests/catalog-caching-and-fonts.test.mjs` (Batch 4 — deferred).
- `supabase/functions/*`, `supabase/migrations/*`, production RLS/schema, Vercel/Supabase env vars.
- Oversized page decomposition (`Profile.tsx`, `Details.tsx`, `Search.tsx`, `Settings.tsx`, `Calendar.tsx`) and `docs/` archival (require separate per-PR authorization).

## 3. Preconditions & Required Authorization
- Sync local `main` cleanly to `dd7b6a2f34edc543f6b1a3164e9c1040ecda70c1` and branch off `main`.
- **Requires explicit user approval** of Groups 1–3 above before any file edit, deletion, or `npm uninstall`.
