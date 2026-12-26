# CineTrekker — Safe Cleanup Approval List

**Date:** 2026-11-25  
**Mode:** Strictly Read-Only Verification (no files deleted or modified)

---

## 1. Confirmed Safe to Remove (Zero References Found)

### 1.1 Dead Application Files & Stubs (23 Files)
All verified via static import graph, dynamic `import()` search, `vite.config.ts`, `vercel.json`, `package.json`, `scripts/`, and `tests/`:
1. `src/components/MediaPreviewModal.tsx` (7-line explicit stub)
2. `src/utils/helpers.ts` (6-line unused `lodash` wrapper)
3. `src/lib/sentry.ts` (13-line unused Sentry initializer)
4. `src/lib/idb.ts` (92-line unused IndexedDB wrapper)
5. `src/lib/cardNormalization.ts` (185-line unused card normalizer)
6. `src/components/details/ActionButtons.tsx` (59 lines)
7. `src/components/details/DetailsInfo.tsx` (25 lines)
8. `src/components/details/MediaGallery.tsx` (174 lines)
9. `src/components/details/StreamingInfo.tsx` (53 lines)
10. `src/components/StreamingBadges.tsx` (223 lines)
11. `src/components/home/DailyReleaseHighlight.tsx` (220 lines)
12. `src/components/OnboardingTooltip.tsx` (157 lines)
13. `src/components/RatingInput.tsx` (81 lines)
14. `src/components/mood-result.utils.ts` (60 lines)
15. `src/hooks/useHiddenRecommendationsQueries.ts` (178 lines)
16. `src/hooks/useKeyboardShortcuts.ts` (54 lines)
17. `src/hooks/useMovieDetails.ts` (26 lines)
18. `src/hooks/useMovieFollowers.ts` (86 lines)
19. `src/hooks/useTrendingSignals.ts` (56 lines)
20. `src/hooks/useWatchProviders.ts` (20 lines)
21. `src/pages/profile.utils.ts` (97 lines, untracked)
22. `lib/tmdbSsr.js` (312 lines, legacy SSR helper)
23. `i18n-coverage-report.md` (generated report artifact)

### 1.2 Unused `src/components/ui/*` Primitives (15 Files — Confirmed Safe)
- `aspect-ratio.tsx`, `breadcrumb.tsx`, `chart.tsx`, `collapsible.tsx`, `context-menu.tsx`, `hover-card.tsx`, `input-otp.tsx`, `LoadingFallback.tsx`, `menubar.tsx`, `navigation-menu.tsx`, `radio-group.tsx`, `resizable.tsx`, `sidebar.tsx`, `SkeletonLoader.tsx`, `table.tsx`, `toggle-group.tsx` *(16 files total; zero imports anywhere)*.

### 1.3 Direct Dependencies Confirmed Safe to Remove (`package.json`)
- `@sentry/node` (`^10.78.0`) — 0 direct or transitive dependents.
- `@sentry/react` (`^10.78.0`) — only imported by dead `src/lib/sentry.ts`.
- `html-to-image` (`^1.11.13`) — 0 direct or transitive dependents.
- `input-otp` (`^1.5.0`) — only imported by unused `ui/input-otp.tsx`.
- `react-resizable-panels` (`^2.1.9`) — only imported by unused `ui/resizable.tsx`.
- `@radix-ui/react-aspect-ratio`, `@radix-ui/react-context-menu`, `@radix-ui/react-hover-card`, `@radix-ui/react-menubar`, `@radix-ui/react-navigation-menu`, `@radix-ui/react-radio-group`, `@radix-ui/react-toggle-group` — only imported by unused `src/components/ui/*` files.
- `playwright` (`^1.64.1` in `devDependencies`) — redundant with `@playwright/test@1.64.1`.

---

## 2. Safe Only After Another File / Config Is Updated

| Target | Prerequisite Before Removal |
|---|---|
| `src/components/WatchlistStats.tsx` | Update `tests/watchlist-premium-hierarchy.test.mjs:14-15` (which currently asserts `<WatchlistStats` is absent via `readFileSync`). |
| `_headers` | Update `scripts/verify-security-config.mjs` and `tests/catalog-caching-and-fonts.test.mjs` to validate `vercel.json` headers directly instead of reading `_headers`. |
| `api/user/followed.js` | Add `GET` handler to `api/follow.ts` and add `/api/user/followed` → `/api/follow` rewrite in `vercel.json`. |
| Root audit `.md` reports (12 files) & `docs/2026-08-*` (~120 files) | Archive into `docs/archive/` (or confirm user no longer needs local audit reports in root). |

---

## 3. Retain (Do NOT Remove)

| Item | Reason to Retain |
|---|---|
| `lodash`, `picomatch`, `scheduler`, `@radix-ui/react-collapsible` | **Transitive dependencies** of `recharts`/`wait-on`, `vite`, `react-dom`, and `@radix-ui/react-accordion` (confirmed via `npm ls`). Likely pinned in `package.json` for security/dedup; keep or move to `overrides` only if intentionally managing CVEs. |
| `@types/lodash`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/use-sync-external-store`, `autoprefixer`, `postcss`, `postcss-selector-parser`, `rollup`, `typescript`, `eslint`, `@typescript-eslint/*`, `concurrently` | Active build, lint, type-check, and tooling dependencies. |
| `src/trusted-types.d.ts`, `src/types/lucide-deep-imports.d.ts`, `src/types/speed-insights.d.ts`, `src/vite-env.d.ts` | Ambient TypeScript declaration files consumed by `tsconfig.json` without explicit imports. |
| `scripts/runtime-audit-policy.mjs` | Imported by `scripts/check-runtime-audit.mjs` and `tests/runtime-audit-policy.test.mjs`. |

---

## 4. Insufficient Evidence (Investigate Before Acting)

| Item | Open Question |
|---|---|
| `supabase/functions/{tmdb-proxy,check-new-episodes,notification-delivery}/*` | `vite.config.ts:67,283` and `src/lib/envValidation.ts:10` still reference `/functions/v1/tmdb-proxy` as a local dev fallback when `TMDB_API_KEY` is unset. Confirm whether any developer workflow or external cron still calls Supabase Edge Functions. |
| 10 standalone scripts in `scripts/` (`capture-production-theme-audit.mjs`, `check-international-search.mjs`, `comprehensive-mobile-audit.mjs`, `live_mobile_first_time_audit.mjs`, `mobile-audit.mjs`, `notify-indexnow.mjs`, `verify-live-*.mjs`, `verify-production-remediation.mjs`) | Not referenced in `package.json` or `.github/workflows/`; `notify-indexnow.mjs` may be used manually post-deploy. Confirm with owner before deleting. |
| `tests/edge-meta-shell.test.mjs`, `tests/site-name-structured-data.test.mjs`, `tests/suggested-people-watched.test.mjs`, `tests/validation.test.mjs` | Unwired from `package.json` `test:unit`; verify whether they should be added to `test:unit` rather than removed. |
