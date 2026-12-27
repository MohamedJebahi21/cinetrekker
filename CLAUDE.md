# Claude Code Instructions

Before working on CineTrekker, you must read and follow the canonical repository engineering guidelines:

1. [docs/AI_RULES.md](docs/AI_RULES.md) (Mandatory engineering rules & workflows)
2. [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) (Current system status, stack, and project map)
3. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (Runtime architecture and security boundaries)
4. [docs/DEFINITION_OF_DONE.md](docs/DEFINITION_OF_DONE.md) (Quality and delivery checklist)
5. [docs/metadata-providers.md](docs/metadata-providers.md) (Multi-provider metadata architecture: TMDB, OMDb, TVmaze)

### Key Architectural Invariants & Constraints:
- Workflow: Follow `UNDERSTAND -> INVESTIGATE -> BRANCH -> PLAN -> IMPLEMENT -> TEST -> VERIFY -> DOCUMENT`.
- Serverless constraint: Strictly maximum 12 Serverless Functions in `api/` on Vercel Hobby. Helper modules must live in `api/_lib/` or `api/metadata/`.
- Rate Limiting: In-memory sliding window in `api/_lib/requestSecurity.js`. Rate limits are set to 240 req/min for `tmdb-proxy` and `enrichment`.
- Database Tables:
  - Lists: `user_watchlist` and `user_watched` (unique `(user_id, media_id, media_type)`).
  - TV Tracking: `followed_shows` and `watched_episodes`.
  - Collections: `collections` and `collection_items`.
- Client resilience: Preserve `public/boot-watchdog.js`, `src/lib/chunkErrorRecovery.ts`, and `src/components/ErrorBoundary.tsx`.
- Package manager: Standardized on `npm` (Node 22 pinned in `.nvmrc`). Never commit pnpm-lock.yaml or yarn.lock.
- Localization: Enforce `react-i18next` for all strings. Validate with `npm run i18n:verify`.
- Testing verification:
  - `npm run test:security`
  - `npm run test:privacy`
  - `npm run test:professionalization`
  - `npm run test:unit`
  - `npm run lint`
  - `npm run type-check`
- Always update `docs/PROJECT_CONTEXT.md` and append an entry in `CHANGELOG.md` upon task completion.

### Navigation — Current State (last updated 2026-11-26)
- **Guest top-bar Sign In:** Labeled button (`<User icon> Sign In`) visible at ≥ 768px. Implemented in `src/components/UnifiedNav.tsx` (PR #84, R08).
- **`/following` navigation label:** "Tracked Shows" in all 6 locales (en/fr/de/es/tr/ar). Implemented in `src/navigation/routes.ts`, `src/pages/Following.tsx`, `src/locales/*.json` (PR #84, R13).
- **Navigation phase:** Phase 2 complete and merged. Phase 3 (R01 — UserProfileDropdown enrichment) not yet authorized.

## Android App Links Association
- Keep `public/.well-known/assetlinks.json` aligned with the Android package and actual release-signing certificate.
- Verify the deployed file and Android host association after website deployment. Add the Play App Signing fingerprint if applicable.

## Audit remediation

Track the 29 findings in `CINETREKKER_AUDIT_TODO.md`. Run `npm run test:audit` for bundled Pages adapter and privacy tests. Production verification and configuration are documented in `docs/audit-remediation.md`.

## Design remediation

See DESIGN_REMEDIATION_TODO.md for the design audit implementation and verification notes. Preserve the Library links, keyboard-accessible desktop menu, policy contents navigation and theme contrast checks when changing these surfaces. Build before running browser smoke tests because they serve the production preview.

Keep the shared MediaCard watched action visible at the bottom-right of the poster, alongside the watchlist action. Preserve the TV episode selection dialog.

## Complete audit follow-up

Track local implementation and operational checks in `CINETREKKER_COMPLETE_AUDIT_TODO.md` and `docs/complete-audit-remediation.md`. Preserve owner-only diary RLS, opt-in guest imports, explicit collection sharing and stable library pagination. Verify staging and deployment separately from local tests.

Production rollout applied the cursor and diary migrations and deployed the hardened TMDB Edge proxy as version 20. Keep the audit runbook current with staging and production evidence.