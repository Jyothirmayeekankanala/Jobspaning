# ADR-001: Next.js API routes instead of a separate backend

- Status: accepted
- Date: 2026-11-13

## Context
The browser should not call the JobSearch API directly. We need a server-side layer that:
- caches responses in Redis, so repeated searches are fast and we stay polite to JobSearch,
- validates the external data with Zod before the UI trusts it,
- cleans employer-written HTML (sanitize-html) and extracts tech skills before sending ads to the browser,
- gives the UI one stable response shape even if JobSearch changes.

The project has one developer and should be cheap to run and deploy. The UI is already Next.js.

## Decision
Use Next.js route handlers (`src/app/api/*/route.ts`) as the backend, in the same app as the UI. Server components call the same `src/lib` code directly (for example the Taxonomy lookup on the home page).

## Consequences
Easier:
- One repo, one build, one deploy.
- UI and API share TypeScript types (`src/lib/jobtech/types.ts`), so a response change breaks the build, not the user.
- No CORS setup, because UI and API share an origin.

Harder:
- Long-running or scheduled work (Milestone 3: BullMQ worker, saved-search alerts) does not fit request/response handlers. It needs a separate worker process that reuses `src/lib`.
- API and UI scale together; we cannot scale the API alone.

Revisit if:
- other clients (mobile app, third parties) need the API with its own versioning,
- API load grows much faster than UI load,
- the worker grows enough logic that a shared backend service is simpler than shared `src/lib` code.
