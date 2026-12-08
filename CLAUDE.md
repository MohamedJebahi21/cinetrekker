# Claude Code Instructions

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
