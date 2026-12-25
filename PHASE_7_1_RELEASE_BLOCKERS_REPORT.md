# Phase 7.1 — Release Blocker Resolution Report

**Project:** CineTrekker  
**Repository:** `F:/My Own Games/CineTrekker/cinetrekker` (`main` @ `0a0e561`)  
**Date:** 2026-11-25

---

## 1. Lockfile Consistency & `npm ci` Verification

### Finding & Resolution
- **Before:** `package.json:151` declared `"@vitejs/plugin-react": "^6.0.1"` (the Windows-compatible Babel Vite plugin), while `package-lock.json:89` still recorded `"@vitejs/plugin-react-swc": "^4.3.3"`, causing a lockfile mismatch.
- **Action Taken:** Ran `npm install --package-lock-only` (updated `package-lock.json` only; preserved `@vitejs/plugin-react@^6.0.1` and did not upgrade unrelated dependencies).
- **Clean `npm ci` Verification:**
  - Confirmed `.npmrc` in repo root sets `legacy-peer-deps=true` (required because `eslint-plugin-react-hooks@5.2.0` peers on `eslint <=9` while `package.json` uses `eslint@^10.14.0`).
  - Tested `npm ci` (with `.npmrc` `legacy-peer-deps=true`) in a clean temporary directory (`%TEMP%\ct-npm-ci-test`) containing only `package.json` and `package-lock.json`:
    - **Exit code:** `0` (`added 474 packages, and audited 475 packages in 15s, found 0 vulnerabilities`).
- **Status:** **Resolved.**

---

## 2. Three-File Dependency Assessment

Searched the entire repository (`package.json`, `tsconfig.json`, ESLint config, `src/`, `api/`, `tests/`, excluding `node_modules/`, `dist/`, and `*.md`): **0 imports or script references** exist to any of the three files.

| File | References Found | Classification | Recommendation |
|---|---|---|---|
| `src/pages/profile.utils.ts` | None | **3. Unrelated pre-existing work / 4. Safe to exclude** | Exclude from release commit |
| `tsconfig.api.json` | None (`npm run type-check` uses `tsconfig.json`) | **2. Development/test-only artifact** (API TS config) / **4. Safe to exclude** | Safe to exclude (or commit as dev-only) |
| `tests/validation.test.mjs` | None (`package.json` `test:unit` does not list it) | **2. Development/test-only artifact** (Phase 2 `CRIT-01` Zod 4 `.issues` regression test; 3/3 pass) | Safe to commit as test-only (optional) or exclude |

---

## 3. Corrected Release Manifest

### Files That MUST Be Committed & Deployed
- **Phase 2 Security & Reliability:**
  - `api/recommend.js`
  - `api/jobs/check-followed-updates.js`
  - `api/_lib/requestSecurity.js`
  - `api/health.js`
  - `src/lib/trustedTypes.ts`
  - `src/contexts/AuthenticatedUserListsProvider.tsx`
- **Phase 5 Browser, Localization & Performance:**
  - `src/components/Footer.tsx`
  - `public/tmdb-logo.svg` *(untracked — stage explicitly)*
  - `src/components/OnboardingQuickStart.tsx`
  - `src/components/home/TonightsPick.tsx`
  - `src/locales/en.json`, `src/locales/ar.json`, `src/locales/fr.json`, `src/locales/es.json`, `src/locales/de.json`, `src/locales/tr.json`
  - `src/pages/Details.tsx`
  - `src/pages/Calendar.tsx`
  - `src/main.tsx`
  - `src/contexts/UserListsContext.tsx`
  - `src/hooks/useSearch.ts`
  - `src/hooks/useWatchedQueries.ts`
  - `src/hooks/useFollowedShows.ts`
- **Build & Lockfile:**
  - `vite.config.ts`
  - `package.json`
  - `package-lock.json` *(updated in Phase 7.1)*
- **Tests:**
  - `tests/notification-worker-runtime.test.mjs`
  - `tests/security-api.test.mjs`
  - `tests/user-experience-remediations.test.mjs`
  - `tests/phase5-browser-remediations.test.mjs` *(untracked — stage explicitly)*

### Separate Database Step (Commit/Apply Only With Authorization)
- `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql`

### Files That Must Remain Excluded
- `FULL_TECHNICAL_AUDIT.md`, `REMEDIATION_REPORT.md`, `RESTORED_SECURITY_FIXES.md`, `PHASE_4_BROWSER_QA_REPORT.md`, `PHASE_5_REMEDIATION_REPORT.md`, `PHASE_6_PRODUCTION_READINESS_REPORT.md`, `PHASE_7_RELEASE_PREPARATION_REPORT.md`, `PHASE_7_1_RELEASE_BLOCKERS_REPORT.md`
- `src/pages/profile.utils.ts`
- `tsconfig.api.json` *(dev-only; not required by CI or Vercel)*
- `tests/validation.test.mjs` *(optional dev/test-only; 3/3 pass if included)*

---

## 4. Vercel Deployment Compatibility

- **`vercel.json`:** `buildCommand: "npm run build"`, `outputDirectory: "dist"`, Node `22.x` in `.nvmrc` / `package.json`.
- **Function Count:** **12 / 12** Vercel Hobby serverless functions (`api/health.js`, `api/tmdb-proxy.js`, `api/edge-meta.js`, `api/sitemap.js`, `api/follow.ts`, `api/notifications.js`, `api/enrichment.ts`, `api/recommend.js`, `api/feedback.js`, `api/client-errors.js`, `api/user/followed.js`, `api/jobs/check-followed-updates.js`). No new function is introduced by this release.

---

## 5. Final Verification Results

| Check | Exit Code | Result |
|---|---|---|
| Clean `npm ci` (temp dir + `.npmrc` `legacy-peer-deps=true`) | `0` | 474 packages installed, 0 vulnerabilities |
| `node --experimental-strip-types --test tests/validation.test.mjs` | `0` | 3/3 passed |
| `npm run test:ci` | `0` | `eslint .`, `tsc --noEmit`, `test:security` (20/20), `test:privacy` (5/5), `test:professionalization` (7/7), `i18n:verify` |
| `npm run test:unit` | `0` | 160/160 passed |
| `npm run build` | `0` | Built in `1.68s` |
| `npm run check:bundle` | `0` | `1123.1 KiB` total preload graph |
| `npm audit --omit=dev` | `0` | 0 vulnerabilities |

---

## 6. Remaining Deployment Blockers

1. **Remote Vercel Environment Variables Unverified:** Local Vercel CLI token is invalid/expired; confirm `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `CRON_SECRET`, `OPENAI_API_KEY`, and Supabase env vars in the Vercel Dashboard before deploying.
2. **Database Migration Pending Authorization:** `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql` has not yet been verified/applied in production Supabase.

---

**Stopped before committing, pushing, migrating, or deploying. Awaiting your explicit authorization.**
