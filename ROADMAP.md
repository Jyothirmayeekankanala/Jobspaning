# Roadmap

Turn each item into a GitHub issue and close it with a PR. Small, frequent commits.

## Milestone 1 – Search that works (week 1–2)
- [x] Typed JobSearch client with Zod validation and tests
- [x] `/api/search` route with Redis read-through cache
- [x] Infinite scroll (respect the API's offset cap)
- [x] Filters: region/municipality and occupation field via Taxonomy API (cache taxonomy for 24h)
- [x] URL-synced search state (shareable links, back button works)
- [x] Ad description expands in the list (sanitized HTML)
- [x] Tech skills per ad (keyword list)
- [x] ADR-001: why Next.js API routes instead of a separate backend

## Milestone 2 – Persistence and accounts (week 3–4)
- [x] Postgres schema: Neon + raw SQL in `db/schema.sql` for now (ADR-002; Drizzle when more tables arrive)
- [ ] Auth (Auth.js / NextAuth with GitHub login)
- [ ] Saved searches (CRUD)
- [x] Application tracker: Mark applied from search, My applications page, statuses Applied / Next steps / Gone for good, applied date, filters by status, date and company
- [ ] Notes per application
- [ ] Kanban view for applications

## Milestone 3 – Background jobs and alerts (week 5–6)
- [ ] Worker process with BullMQ on Redis
- [ ] Scheduled job: re-run saved searches, detect new ads, store seen ad IDs
- [ ] Email alerts (Resend or similar) with daily digest option
- [ ] Rate limiting on public API routes (Redis sliding window)
- [ ] Retries with exponential backoff for JobSearch calls

## Milestone 4 – Trends (week 7–8)
- [ ] Nightly snapshot job: store counts per occupation/region/skill
- [ ] Skill extraction from ad text (start with a keyword list: React, Vue, TypeScript, Node…)
- [ ] Charts: ads over time, top skills, remote share
- [ ] Salary-type breakdown (most ads only give a salary *type*, so be honest about the data)

## Milestone 5 – Observability and deploy (week 9+)
- [ ] Prometheus metrics endpoint (request latency, cache hit ratio, queue depth)
- [ ] Grafana + Prometheus in docker-compose, committed dashboard JSON
- [ ] Structured logging
- [ ] Deploy (Vercel for web + Railway/Fly for worker, Redis, Postgres)
- [ ] Playwright end-to-end tests

## Later ideas
- Real-time "new ads" notifications in the UI (Server-Sent Events or WebSockets)
- Compare two cities or occupations side by side
- Vue version of the dashboard as a separate package to keep Vue fresh
