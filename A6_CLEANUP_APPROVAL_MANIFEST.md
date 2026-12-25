# A6 — Cleanup Approval Manifest

**Baseline:** `main` @ `c0a6da7287ef8b6bdec573f846b6ffc541c93a9d`  
**Date:** 2026-11-26

---

## 1. Confirmed Safe Application Files (23 Files — 2,253 Lines)

| Exact Path | Lines | Evidence Supporting Removal |
|---|---|---|
| `src/components/MediaPreviewModal.tsx` | 7 | Explicit stub (`// MediaPreviewModal removed`); 0 repo references |
| `src/utils/helpers.ts` | 6 | 0 imports; only caller of `lodash/debounce` & `lodash/uniqBy` |
| `src/lib/sentry.ts` | 13 | 0 imports; only caller of `@sentry/react` |
| `src/lib/idb.ts` | 92 | 0 imports anywhere in `src/`, `api/`, `tests/` |
| `src/lib/cardNormalization.ts` | 185 | 0 imports anywhere |
| `src/components/details/ActionButtons.tsx` | 59 | 0 imports; superseded by `Details.tsx` |
| `src/components/details/DetailsInfo.tsx` | 25 | 0 imports; superseded by `Details.tsx` |
| `src/components/details/MediaGallery.tsx` | 174 | 0 imports; superseded by `Details.tsx` |
| `src/components/details/StreamingInfo.tsx` | 53 | 0 imports; superseded by `Details.tsx` |
| `src/components/StreamingBadges.tsx` | 223 | 0 imports anywhere |
| `src/components/home/DailyReleaseHighlight.tsx` | 220 | 0 imports anywhere |
| `src/components/OnboardingTooltip.tsx` | 157 | 0 imports; replaced by `OnboardingQuickStart.tsx` |
| `src/components/RatingInput.tsx` | 81 | 0 imports anywhere |
| `src/components/mood-result.utils.ts` | 60 | 0 imports anywhere |
| `src/components/WatchlistStats.tsx` | 168 | 0 imports (`watchlist-premium-hierarchy.test.mjs` reads `Watchlist.tsx` only) |
| `src/hooks/useHiddenRecommendationsQueries.ts` | 178 | 0 imports anywhere |
| `src/hooks/useKeyboardShortcuts.ts` | 54 | 0 imports (`App.tsx` uses `KeyboardShortcuts.tsx`) |
| `src/hooks/useMovieDetails.ts` | 26 | 0 imports anywhere |
| `src/hooks/useMovieFollowers.ts` | 86 | 0 imports anywhere |
| `src/hooks/useTrendingSignals.ts` | 56 | 0 imports anywhere |
| `src/hooks/useWatchProviders.ts` | 20 | 0 imports anywhere |
| `src/pages/profile.utils.ts` | 97 | Untracked pre-existing file; 0 imports anywhere |
| `lib/tmdbSsr.js` | 313 | Legacy SSR helper; 0 imports in `api/`, `src/`, `scripts/`, `tests/` |

## 2. Confirmed Safe UI Primitives (16 Files — 1,986 Lines)

All in `src/components/ui/` with 0 imports across `src/`, `api/`, `tests/`, `scripts/`, and no barrel `index.ts`:
- `aspect-ratio.tsx` (6), `breadcrumb.tsx` (91), `chart.tsx` (304), `collapsible.tsx` (10), `context-menu.tsx` (179), `hover-card.tsx` (28), `input-otp.tsx` (62), `LoadingFallback.tsx` (23), `menubar.tsx` (208), `navigation-menu.tsx` (116), `radio-group.tsx` (37), `resizable.tsx` (38), `sidebar.tsx` (618), `SkeletonLoader.tsx` (143), `table.tsx` (73), `toggle-group.tsx` (50).

## 3. Confirmed Safe Direct Dependencies (13 Packages)

| Package | Section | Evidence (`npm ls` + Repo Scan) |
|---|---|---|
| `@sentry/node` | `dependencies` | 0 imports; 0 transitive dependents |
| `@sentry/react` | `dependencies` | Only imported by dead `src/lib/sentry.ts`; 0 transitive dependents |
| `html-to-image` | `dependencies` | 0 imports; 0 transitive dependents |
| `input-otp` | `dependencies` | Only imported by unused `src/components/ui/input-otp.tsx`; 0 transitive dependents |
| `react-resizable-panels` | `dependencies` | Only imported by unused `src/components/ui/resizable.tsx`; 0 transitive dependents |
| `@radix-ui/react-aspect-ratio` | `dependencies` | Only imported by unused `ui/aspect-ratio.tsx`; 0 transitive dependents |
| `@radix-ui/react-context-menu` | `dependencies` | Only imported by unused `ui/context-menu.tsx`; 0 transitive dependents |
| `@radix-ui/react-hover-card` | `dependencies` | Only imported by unused `ui/hover-card.tsx`; 0 transitive dependents |
| `@radix-ui/react-menubar` | `dependencies` | Only imported by unused `ui/menubar.tsx`; 0 transitive dependents |
| `@radix-ui/react-navigation-menu` | `dependencies` | Only imported by unused `ui/navigation-menu.tsx`; 0 transitive dependents |
| `@radix-ui/react-radio-group` | `dependencies` | Only imported by unused `ui/radio-group.tsx`; 0 transitive dependents |
| `@radix-ui/react-toggle-group` | `dependencies` | Only imported by unused `ui/toggle-group.tsx`; 0 transitive dependents |
| `playwright` | `devDependencies` | Redundant with `@playwright/test@1.64.1` (which bundles `playwright@1.64.1` deduped) |

## 4. Items Requiring Prerequisite Changes

- **`_headers`** (`SAFE AFTER PREREQUISITE`): Update `scripts/verify-security-config.mjs` and `tests/catalog-caching-and-fonts.test.mjs` to validate `vercel.json` headers only before removing `_headers`.

## 5. Items Requiring Further Investigation / Retain

- **Retain (`package.json` transitive pins):** `lodash`, `picomatch`, `scheduler`, `@radix-ui/react-collapsible`.
- **Retain (active gitignored artifact):** `i18n-coverage-report.md` (used by `npm run i18n:report`).

## 6. Explicitly Excluded From Cleanup (Do Not Touch)

- `supabase/functions/tmdb-proxy/`, `supabase/functions/check-new-episodes/`, `supabase/functions/notification-delivery/` (`vite.config.ts` & `src/lib/envValidation.ts` reference `/functions/v1/tmdb-proxy` as dev fallback).
- Standalone scripts: `capture-production-theme-audit.mjs`, `check-international-search.mjs`, `comprehensive-mobile-audit.mjs`, `live_mobile_first_time_audit.mjs`, `mobile-audit.mjs`, `notify-indexnow.mjs`, `verify-live-*.mjs`, `verify-production-remediation.mjs`.
- All Supabase migrations, RLS policies, production config, A7 page decomposition, and A8 doc archival.
