# A6 — Dead Code & Dependency Cleanup Audit Report

**Repository:** `MohamedJebahi21/cinetrekker` (`main` @ `c0a6da7287ef8b6bdec573f846b6ffc541c93a9d`)  
**Production URL:** `https://cinetrekker.vercel.app`  
**Audit Date:** 2026-11-26  
**Mode:** Strictly Read-Only Investigation (no files modified, deleted, or uninstalled)

---

## 1. Repository Baseline
- **Branch:** `main` (`c0a6da7287ef8b6bdec573f846b6ffc541c93a9d`, Phase 1 merge commit)
- **Tracked Modifications:** None (`0` modified tracked files)
- **Preserved State:** All 17 pre-existing untracked `.md` audit/review reports, `src/pages/profile.utils.ts`, and all 5 git stashes (`stash@{0}`–`stash@{4}`) remain intact.

---

## 2. Investigation Methodology
1. **Repo-wide Reference Scan (`a6-verify.cjs`):** Searched every non-report file in `src/`, `api/`, `lib/`, `scripts/`, `tests/`, `supabase/`, `public/`, `.github/`, and root config files for basename, relative-path, and `@/` alias references, plus verified absence of barrel `index.ts` files in `src/components/details/`, `src/hooks/`, and `src/components/ui/`.
2. **Dependency Tree Verification (`npm ls`):** Checked direct vs transitive ownership for all 17 suspected/retained `package.json` entries.
3. **Test & Config Inspection:** Read `tests/watchlist-premium-hierarchy.test.mjs`, `scripts/verify-security-config.mjs`, and `tests/catalog-caching-and-fonts.test.mjs` directly.

---

## 3. Detailed Findings

### 3.1 Dead Application Files (`23` Confirmed Safe to Remove + `1` Safe After Prerequisite + `1` Retain)
- **23 Confirmed Safe to Remove (`2,253` lines total):** Zero static imports, zero dynamic `import()` calls, zero barrel exports, and zero test/script/config references across the entire repository (ignoring `tsconfig.tsbuildinfo` cache).
  - Includes `src/components/MediaPreviewModal.tsx` (7-line explicit stub), `src/utils/helpers.ts` (6 lines), `src/lib/{sentry,idb,cardNormalization}.ts` (290 lines), 4 orphaned `src/components/details/*` files (311 lines), `StreamingBadges.tsx` (223), `DailyReleaseHighlight.tsx` (220), `OnboardingTooltip.tsx` (157), `RatingInput.tsx` (81), `mood-result.utils.ts` (60), `WatchlistStats.tsx` (168 — `tests/watchlist-premium-hierarchy.test.mjs:14-15` reads `Watchlist.tsx`, not `WatchlistStats.tsx`), 6 unused hooks (`useHiddenRecommendationsQueries`, `useKeyboardShortcuts`, `useMovieDetails`, `useMovieFollowers`, `useTrendingSignals`, `useWatchProviders`, totaling 396 lines), `src/pages/profile.utils.ts` (97 lines, untracked), and `lib/tmdbSsr.js` (313 lines).
- **1 Safe After Prerequisite (`_headers`, 11 lines):** Netlify/Cloudflare Pages header file unused by Vercel, but currently read by `scripts/verify-security-config.mjs:4` and `tests/catalog-caching-and-fonts.test.mjs:30`.
- **1 Retain (`i18n-coverage-report.md`):** Already gitignored (`.gitignore`) and generated locally by `package.json` `i18n:report` (`scripts/i18n-coverage-report.mjs`).

### 3.2 Unused UI Primitives (`16` Confirmed Safe to Remove — `1,986` Lines Total)
All 16 `src/components/ui/*` files (`aspect-ratio.tsx`, `breadcrumb.tsx`, `chart.tsx`, `collapsible.tsx`, `context-menu.tsx`, `hover-card.tsx`, `input-otp.tsx`, `LoadingFallback.tsx`, `menubar.tsx`, `navigation-menu.tsx`, `radio-group.tsx`, `resizable.tsx`, `sidebar.tsx`, `SkeletonLoader.tsx`, `table.tsx`, `toggle-group.tsx`) have **zero references** in `src/`, `api/`, `tests/`, `scripts/`, or Storybook/doc registries. (`EnhancedStats.tsx` and `YearInReview.tsx` import `recharts` directly rather than `ui/chart.tsx`.)

### 3.3 Direct Dependency Audit (`13` Confirmed Safe to Remove, `4` Retain)
- **13 Confirmed Safe to Remove (`npm ls` verified 0 direct or transitive dependents):**
  - *Runtime (`dependencies`):* `@sentry/node`, `@sentry/react`, `html-to-image`, `input-otp`, `react-resizable-panels`, `@radix-ui/react-aspect-ratio`, `@radix-ui/react-context-menu`, `@radix-ui/react-hover-card`, `@radix-ui/react-menubar`, `@radix-ui/react-navigation-menu`, `@radix-ui/react-radio-group`, `@radix-ui/react-toggle-group` (12 runtime packages).
  - *Dev (`devDependencies`):* `playwright` (`1.64.1` is deduped inside `@playwright/test@1.64.1`).
- **4 Retain (Transitive Dependencies Verified via `npm ls`):**
  - `lodash@4.18.1` (transitive via `recharts` & `wait-on`), `picomatch@4.0.7` (transitive via `vite`), `scheduler@0.28.0` (transitive via `react-dom`), `@radix-ui/react-collapsible@1.2.1` (transitive via `@radix-ui/react-accordion`). Removing them from `package.json` would not remove them from `node_modules` and could drop intentional security version pins.

---

## 4. Quantified Cleanup Opportunity (Measured vs Estimated)

| Metric | Value | Basis |
|---|---|---|
| Confirmed dead application files | **23 files** (`2,253` lines) | Measured (`a6-verify.cjs`) |
| Confirmed unused UI primitives | **16 files** (`1,986` lines) | Measured (`a6-verify.cjs`) |
| Total removable source lines (Batches 1 + 2) | **4,239 lines** (`39` files) | Measured |
| Confirmed unused direct dependencies | **13 packages** (`12` prod + `1` dev) | Measured (`npm ls`) |
| Production JS bundle impact | **~0 KiB runtime change** | Measured/Verified: dead files & unused `@radix-ui`/`@sentry`/`html-to-image` are already tree-shaken out of `dist/assets/` by Vite/Rollup |
| Lockfile / `npm ci` install impact | **Fewer packages** (modest install & audit reduction) | Estimated (exact package delta depends on `npm uninstall` resolution) |
| Maintenance complexity | **High reduction** (`-39` dead files, `-13` unused deps, clearer `src/components/ui/` & `src/hooks/` surface) | Qualitative |

---

## 5. Risks, Limitations & Final Recommendation
- **Risks:** Deleting `src/components/ui/*` removes unused shadcn scaffolding if a future feature wants them (easily restored via `npx shadcn@latest add <component>`). Removing `_headers` without updating `verify-security-config.mjs` and `catalog-caching-and-fonts.test.mjs` would fail tests.
- **Recommendation:** Proceed with **Batch 1 → Batch 2 → Batch 3 → Batch 4** only after explicit approval of `A6_CLEANUP_APPROVAL_MANIFEST.md`, keeping each batch as its own small, independently verified commit on a feature branch.
