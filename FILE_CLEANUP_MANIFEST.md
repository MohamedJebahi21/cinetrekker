# CineTrekker — File Cleanup Manifest

**Date:** 2026-11-25  
**Scope:** Repository-wide classification (`Keep`, `Remove Candidate`, `Update`, `Investigate`) based on static import graphs, dynamic imports, `package.json` scripts, `vercel.json`, `vite.config.ts`, `.github/workflows/`, and test references.

---

## 1. Remove Candidates (Verified Unused or Obsolete)

### 1.1 Dead Source Files & Stubs (`src/`, `lib/`)

| Exact Path | Current Purpose | Evidence Unused / Obsolete | Dynamic / Script / Test Refs | Prod Break Risk | Confidence | Recommended Action |
|---|---|---|---|---|---|---|
| `src/components/MediaPreviewModal.tsx` | 7-line empty stub (`// MediaPreviewModal removed — kept as a small stub for incremental cleanup.`) | Zero imports anywhere in `src/`, `tests/`, `scripts/` | None | None | **High** | Remove |
| `src/utils/helpers.ts` | 6-line wrapper importing `lodash/debounce` and `lodash/uniqBy` | Zero imports anywhere; only caller of `lodash` | None | None | **High** | Remove (enables removing `lodash`) |
| `src/lib/sentry.ts` | 13-line `@sentry/react` initializer | Zero imports in `main.tsx`, `ErrorBoundary.tsx`, or anywhere else | None | None | **High** | Remove (enables removing `@sentry/react` & `@sentry/node`) |
| `src/lib/idb.ts` | 92-line IndexedDB wrapper | Zero imports anywhere in `src/` or `tests/` | None | None | **High** | Remove |
| `src/lib/cardNormalization.ts` | 185-line card normalization helper | Zero imports anywhere in `src/` or `tests/` | None | None | **High** | Remove |
| `src/components/details/ActionButtons.tsx` | 59-line details action bar | Zero imports; superseded by `Details.tsx` | None | None | **High** | Remove (or re-adopt during `Details.tsx` split) |
| `src/components/details/DetailsInfo.tsx` | 25-line details info block | Zero imports; superseded by `Details.tsx` | None | None | **High** | Remove |
| `src/components/details/MediaGallery.tsx` | 174-line details media gallery | Zero imports; superseded by `Details.tsx` | None | None | **High** | Remove (or re-adopt during `Details.tsx` split) |
| `src/components/details/StreamingInfo.tsx` | 53-line details streaming block | Zero imports; superseded by `Details.tsx` | None | None | **High** | Remove |
| `src/components/StreamingBadges.tsx` | 223-line standalone streaming badge component | Zero imports anywhere | None | None | **High** | Remove |
| `src/components/home/DailyReleaseHighlight.tsx` | 220-line legacy home highlight card | Zero imports anywhere | None | None | **High** | Remove |
| `src/components/OnboardingTooltip.tsx` | 157-line legacy onboarding tooltip | Zero imports anywhere; replaced by `OnboardingQuickStart.tsx` | None | None | **High** | Remove |
| `src/components/RatingInput.tsx` | 81-line star rating input | Zero imports anywhere | None | None | **High** | Remove |
| `src/components/mood-result.utils.ts` | 60-line mood recommender helper | Zero imports anywhere | None | None | **High** | Remove |
| `src/components/WatchlistStats.tsx` | 168-line watchlist stats widget | Zero imports; `tests/watchlist-premium-hierarchy.test.mjs` explicitly asserts it is NOT used | Assertion-only (`doesNotMatch`) | None | **High** | Remove (update test assertion if needed) |
| `src/hooks/useHiddenRecommendationsQueries.ts` | 178-line hidden recommendations hook | Zero imports anywhere | None | None | **High** | Remove |
| `src/hooks/useKeyboardShortcuts.ts` | 54-line shortcut hook | Zero imports; `App.tsx` lazy-loads `KeyboardShortcuts` component directly | None | None | **High** | Remove |
| `src/hooks/useMovieDetails.ts` | 26-line TMDB movie detail hook | Zero imports anywhere | None | None | **High** | Remove |
| `src/hooks/useMovieFollowers.ts` | 86-line follower count hook | Zero imports anywhere | None | None | **High** | Remove |
| `src/hooks/useTrendingSignals.ts` | 56-line trending signals hook | Zero imports anywhere | None | None | **High** | Remove |
| `src/hooks/useWatchProviders.ts` | 20-line watch providers hook | Zero imports anywhere | None | None | **High** | Remove |
| `src/pages/profile.utils.ts` | 97-line untracked profile animation/types helper | Zero imports anywhere; untracked | None | None | **High** | Remove |
| `lib/tmdbSsr.js` | 312-line legacy SSR TMDB helper | Zero imports in `api/`, `src/`, `scripts/`, `tests/` | None | None | **High** | Remove |

### 1.2 Unused `src/components/ui/*` Shadcn Primitives (16 Files)

All 16 files below have **zero imports** in `src/`, `tests/`, or `scripts/`:
- `src/components/ui/aspect-ratio.tsx` (6 lines)
- `src/components/ui/breadcrumb.tsx` (91 lines)
- `src/components/ui/chart.tsx` (304 lines — `EnhancedStats.tsx` & `YearInReview.tsx` import `recharts` directly)
- `src/components/ui/collapsible.tsx` (10 lines)
- `src/components/ui/context-menu.tsx` (179 lines)
- `src/components/ui/hover-card.tsx` (28 lines)
- `src/components/ui/input-otp.tsx` (62 lines)
- `src/components/ui/LoadingFallback.tsx` (23 lines)
- `src/components/ui/menubar.tsx` (208 lines)
- `src/components/ui/navigation-menu.tsx` (116 lines)
- `src/components/ui/radio-group.tsx` (37 lines)
- `src/components/ui/resizable.tsx` (38 lines)
- `src/components/ui/sidebar.tsx` (618 lines)
- `src/components/ui/SkeletonLoader.tsx` (143 lines)
- `src/components/ui/table.tsx` (73 lines)
- `src/components/ui/toggle-group.tsx` (50 lines)

**Confidence:** **High** | **Action:** Remove unused primitives and their corresponding unused `@radix-ui/*`, `input-otp`, and `react-resizable-panels` packages.

### 1.3 Root Clutter, Untracked Reports & Legacy Configs

| Exact Path | Purpose | Evidence | Confidence | Recommended Action |
|---|---|---|---|---|
| `FULL_TECHNICAL_AUDIT.md`, `REMEDIATION_REPORT.md`, `RESTORED_SECURITY_FIXES.md`, `PHASE_4_BROWSER_QA_REPORT.md`, `PHASE_5_REMEDIATION_REPORT.md`, `PHASE_6_PRODUCTION_READINESS_REPORT.md`, `PHASE_7_RELEASE_PREPARATION_REPORT.md`, `PHASE_7_1_RELEASE_BLOCKERS_REPORT.md` | Local untracked audit/remediation reports | Not referenced by build, runtime, or CI | **High** | Archive to `docs/archive/2026-11/` or remove after review |
| `_headers` | Netlify/Cloudflare Pages security header config | Vercel ignores `_headers` and uses `vercel.json`; only referenced by `scripts/verify-security-config.mjs` & `tests/catalog-caching-and-fonts.test.mjs` | **Medium** | Remove `_headers` after updating those 2 scripts/tests to validate `vercel.json` directly |
| `i18n-coverage-report.md` | Generated output from `npm run i18n:report` | Generated artifact | **High** | Remove and add to `.gitignore` |

---

## 2. Files Requiring Investigation (`D. Investigate`)

| Exact Path | Purpose | Why Investigation Is Needed |
|---|---|---|
| `supabase/functions/{tmdb-proxy,check-new-episodes,notification-delivery}/*` | Legacy Supabase Edge Functions | `vite.config.ts:67,283` and `src/lib/envValidation.ts:10` still reference `/functions/v1/tmdb-proxy` as a dev fallback when `TMDB_API_KEY` is absent; verify if any cron or local dev workflow still calls them before removing. |
| `scripts/capture-production-theme-audit.mjs`, `check-international-search.mjs`, `comprehensive-mobile-audit.mjs`, `live_mobile_first_time_audit.mjs`, `mobile-audit.mjs`, `notify-indexnow.mjs`, `verify-live-*.mjs`, `verify-production-remediation.mjs`, `verify-security-config.mjs` | 10 standalone audit/ops scripts in `scripts/` | Not referenced by `package.json` or `.github/workflows/`; determine which are reusable operational tools (`notify-indexnow.mjs`) vs one-off historical scripts to remove. |
| `design-review/` & `lighthouse-desktop-report/` & `.tmp/` & `.kilo/` | Local review screenshots & tool caches | Untracked/gitignored local artifacts; safe to clean locally after confirming `.gitignore` coverage. |
| `tsconfig.api.json` | Untracked API TypeScript config | Not wired into `npm run type-check`; either adopt in CI to type-check `api/` or remove. |
| `tests/validation.test.mjs`, `tests/edge-meta-shell.test.mjs`, `tests/site-name-structured-data.test.mjs`, `tests/suggested-people-watched.test.mjs` | 4 unwired unit tests | Verify they pass cleanly and wire into `package.json` `test:unit` (or remove if superseded). |

---

## 3. Files Requiring Updates (`C. Update`)

- **Oversized Pages to Decompose:** `src/pages/Profile.tsx` (3,668 lines), `src/pages/Details.tsx` (1,760 lines), `src/pages/Search.tsx` (1,625 lines), `src/pages/Settings.tsx` (1,566 lines), `src/pages/Calendar.tsx` (1,525 lines).
- **Bundle Optimization:** `src/pages/Profile.tsx:42` — move `validateDisplayName` and `sanitizeBio` to dynamic `await import("@/lib/validation")` inside submit handlers (matching `UserListsContext`, `useSearch`, etc.).
- **API Consolidation & Guard Extraction:** Merge `api/user/followed.js` (`GET`) into `api/follow.ts` + `vercel.json` rewrite (frees 1/12 Hobby function slot); extract shared auth+rate-limit preamble into `api/_lib/requestSecurity.js`.
- **Lint & Type-Check Configs:** `eslint.config.js` (enable `@typescript-eslint/no-unused-vars` with `argsIgnorePattern: "^_"` and lint `api/**/*.js`), `tsconfig.json` / `tsconfig.api.json` (include `api/` in type-checking).
- **Docs Consolidation:** Move ~120 dated `docs/2026-08-*` audit logs into `docs/archive/` so canonical docs stay clean.

---

## 4. Files to Keep (`A. Keep`)

All active `src/` pages (43 routes), active `src/components/`, active `src/contexts/` (6 files), active `src/hooks/` (31 active hooks), `src/services/{profile,social,tmdb}.ts`, `src/locales/*.json` (6 locales), ambient `.d.ts` files (`src/vite-env.d.ts`, `src/trusted-types.d.ts`, `src/types/*.d.ts`), `public/*` (16 assets including `boot-watchdog.js` and `tmdb-logo.svg`), all 12 `api/` endpoints (11 after `user/followed.js` consolidation) and `api/_lib/*`, all `supabase/migrations/*` (36 files), active `scripts/*`, active `tests/*`, and canonical root/docs files (`package.json`, `package-lock.json`, `vercel.json`, `vite.config.ts`, `tailwind.config.ts`, `playwright.config.ts`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `docs/{AI_RULES,PROJECT_CONTEXT,ARCHITECTURE,DEFINITION_OF_DONE,metadata-providers,security-exceptions,design-context}.md`).
