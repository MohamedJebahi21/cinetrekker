# A7 — Cleanup Candidates Inventory

**Date:** 2026-11-26  
**Baseline:** `main` @ `dd7b6a2f34edc543f6b1a3164e9c1040ecda70c1` (local `cleanup/a6-dead-code` @ `5a6f9ce`)

---

## 1. Confirmed Dead Backend & Frontend Files (11 Files — 901 Lines)

| File Path | Lines | Evidence of Non-Usage (`a7-discover.cjs` + `rg`) | Confidence | Action |
|---|---|---|---|---|
| `api/_lib/rateLimitMiddleware.ts` | 257 | Zero imports anywhere; superseded by `api/_lib/requestSecurity.js` | **Confirmed** | Remove |
| `api/_lib/metadata/idMatcher.ts` | 193 | Zero imports in `api/enrichment.ts` or `api/_lib/metadata/providers/*` | **Confirmed** | Remove |
| `api/_lib/metadata/normalizer.ts` | 240 | Zero imports anywhere in `api/` | **Confirmed** | Remove |
| `src/components/PageSkeleton.tsx` | 32 | Zero imports (`AppRoutes.tsx` & `ProfilePageSkeletons.tsx` use custom skeletons) | **Confirmed** | Remove |
| `src/hooks/useDailyReleases.ts` | 149 | Zero imports; orphaned when `DailyReleaseHighlight.tsx` was removed | **Confirmed** | Remove |
| `src/components/ui/navigation-menu-variants.ts` | 6 | Zero imports; orphaned by Batch 2 removal of `navigation-menu.tsx` | **Confirmed** | Remove |
| `src/components/ui/sidebar-constants.ts` | 7 | Zero imports; orphaned by Batch 2 removal of `sidebar.tsx` | **Confirmed** | Remove |
| `src/components/ui/sidebar-context.ts` | 23 | Zero imports; orphaned by Batch 2 removal of `sidebar.tsx` | **Confirmed** | Remove |
| `src/components/ui/toggle.tsx` | 18 | Zero imports outside `toggle-group.tsx` (removed in Batch 2) | **Confirmed** | Remove |
| `src/components/ui/toggle-variants.ts` | 29 | Only imported by unused `src/components/ui/toggle.tsx` | **Confirmed** | Remove |
| `src/components/ui/separator.tsx` | 21 | Zero imports across `src/`, `tests/`, `scripts/` | **Confirmed** | Remove |

## 2. Newly Exposed Unused Direct Dependencies (2 Packages)

| Package | Section | Evidence | Confidence | Action |
|---|---|---|---|---|
| `@radix-ui/react-toggle` | `dependencies` | Only imported by unused `src/components/ui/toggle.tsx` (after `toggle-group.tsx` removal) | **Confirmed** | Remove (after `ui/toggle.tsx`) |
| `@radix-ui/react-separator` | `dependencies` | Only imported by unused `src/components/ui/separator.tsx` | **Confirmed** | Remove (after `ui/separator.tsx`) |

## 3. Prerequisite-Gated Candidate (Batch 4 — Deferred)
- `_headers` (11 lines) — requires updating `scripts/verify-security-config.mjs:4` and `tests/catalog-caching-and-fonts.test.mjs:30` and confirming no Netlify/Cloudflare deployment target.

## 4. Explicit Exclusions (Do Not Touch Without Separate Authorization)
- `src/pages/profile.utils.ts` (pre-existing untracked user work)
- All 24 untracked `.md` audit/review reports & all 5 Git stashes
- `supabase/functions/*`, `supabase/migrations/*`, standalone `scripts/*`, `lodash`, `picomatch`, `scheduler`, `@radix-ui/react-collapsible`.
