# GitHub Copilot Instructions

### Important Principles:
- Treat the repository as the sole source of truth.
- Follow `UNDERSTAND -> INVESTIGATE -> BRANCH -> PLAN -> IMPLEMENT -> TEST -> VERIFY -> DOCUMENT`.
- Never commit directly to `main` (branch protection is enabled).
- Package manager: standardized on `npm` (Node 22 in `.nvmrc`).
- Maximum 12 Serverless Functions in `api/` on Vercel Hobby. Helpers must live in `api/_lib/`.
- Follow the existing code style, UI primitives in `src/components/ui/`, and tokens in `tailwind.config.ts`.
- Never expose private server secrets in client code.
- Ensure all new user-facing strings are localized with `react-i18next`.
- Preserve chunk error recovery in `src/lib/chunkErrorRecovery.ts` and `src/components/ErrorBoundary.tsx`.
