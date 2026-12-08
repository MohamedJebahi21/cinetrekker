# Agent notes for CineTrekker
- **The repository is the source of truth**: Inspect the code; never guess.
- **Workflow**: `UNDERSTAND -> INVESTIGATE -> BRANCH -> PLAN -> IMPLEMENT -> TEST -> VERIFY -> DOCUMENT`.
- **Existing-code first**: Check `src/lib/`, `src/contexts/`, `src/components/ui/`, and existing services before creating new abstractions.
- **Minimal changes**: Make the smallest correct change. Do not refactor unrelated files.
- **Serverless constraint**: Strictly maximum 12 Serverless Functions in `api/` on Vercel Hobby. Helper modules must live in `api/_lib/` or `api/metadata/`.
- **Package manager**: Strictly use `npm` (Node 22 pinned in `.nvmrc`). Never use pnpm or yarn.
- **Client resilience**: Preserve boot watchdog (`public/boot-watchdog.js`) and chunk load error auto-recovery (`src/lib/chunkErrorRecovery.ts`, `src/components/ErrorBoundary.tsx`).
- **Database Tables**: Schema uses `user_watchlist`, `user_watched`, `followed_shows`, `watched_episodes`, `collections`, `collection_items`.
- **Run verification**: Always run relevant tests (`npm run test:security`, `npm run test:privacy`, `npm run test:professionalization`, `npm run test:unit`, `npm run lint`, `npm run type-check`, `npm run i18n:verify`).
