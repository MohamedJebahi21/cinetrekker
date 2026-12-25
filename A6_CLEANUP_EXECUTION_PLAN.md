# A6 — Cleanup Execution Plan

**Target Branch Strategy:** Dedicated branch off `main` (e.g., `cleanup/a6-dead-code`), 1 atomic commit per batch.

---

## Batch 1 — Dead Application Files (`23` Files)
- **Exact Files:** All 23 files in `A6_CLEANUP_APPROVAL_MANIFEST.md` §1 (`MediaPreviewModal.tsx`, `src/utils/helpers.ts`, `src/lib/{sentry,idb,cardNormalization}.ts`, 4 `src/components/details/*` files, `StreamingBadges.tsx`, `DailyReleaseHighlight.tsx`, `OnboardingTooltip.tsx`, `RatingInput.tsx`, `mood-result.utils.ts`, `WatchlistStats.tsx`, 6 unused hooks in `src/hooks/`, `src/pages/profile.utils.ts`, `lib/tmdbSsr.js`).
- **Prerequisites:** None.
- **Expected Behavior:** Zero runtime, route, or UI change.
- **Regression Risk:** Very Low (verified 0 imports repo-wide).
- **Verification Commands:** `npm run test:ci && npm run test:unit && npm run build`
- **Rollback:** `git revert <batch1-sha>` (and restore untracked `profile.utils.ts` from backup if needed).

## Batch 2 — Unused UI Primitives (`16` Files)
- **Exact Files:** All 16 unused `src/components/ui/*.tsx` files in `A6_CLEANUP_APPROVAL_MANIFEST.md` §2.
- **Prerequisites:** None (can run independently of Batch 1).
- **Expected Behavior:** Zero runtime or UI change.
- **Regression Risk:** Very Low (easily restored via `npx shadcn@latest add <name>`).
- **Verification Commands:** `npm run test:ci && npm run test:unit && npm run build`
- **Rollback:** `git revert <batch2-sha>`

## Batch 3 — Unused Direct Dependencies (`13` Packages)
- **Exact Packages:** `npm uninstall @sentry/node @sentry/react html-to-image input-otp react-resizable-panels @radix-ui/react-aspect-ratio @radix-ui/react-context-menu @radix-ui/react-hover-card @radix-ui/react-menubar @radix-ui/react-navigation-menu @radix-ui/react-radio-group @radix-ui/react-toggle-group` and `npm uninstall -D playwright`. (**Retain** `lodash`, `picomatch`, `scheduler`, `@radix-ui/react-collapsible`.)
- **Prerequisites:** Batches 1 and 2 must be completed first (`src/lib/sentry.ts` and unused `src/components/ui/*` files removed so `tsc`/`vite` do not fail on missing modules).
- **Expected Behavior:** `package.json` & `package-lock.json` updated cleanly; `npm ci` succeeds.
- **Regression Risk:** Low (test Playwright smoke tests specifically after removing redundant `playwright` devDependency to confirm `@playwright/test` supplies all needed binaries).
- **Verification Commands:** `npm ci && npm run test:ci && npm run test:unit && npm run build && npm audit --omit=dev && npm run test:smoke`
- **Rollback:** `git revert <batch3-sha> && npm ci`

## Batch 4 — Test & Configuration Prerequisite Updates (`_headers`)
- **Exact Files:** `scripts/verify-security-config.mjs`, `tests/catalog-caching-and-fonts.test.mjs`, `_headers` (remove).
- **Prerequisites:** Separate confirmation that no Netlify/Cloudflare Pages deployment target is used.
- **Expected Behavior:** Security header and CSP font tests validate `vercel.json` (and `vite.config.ts`) directly without reading `_headers`.
- **Regression Risk:** Very Low.
- **Verification Commands:** `node ./scripts/verify-security-config.mjs && npm run test:unit && npm run test:ci`
- **Rollback:** `git revert <batch4-sha>`
