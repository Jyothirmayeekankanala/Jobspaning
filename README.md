# Jobbspaning

A Swedish job market tracker built on Arbetsförmedlingen’s open **JobSearch API** (JobTech Dev).
Search Platsbanken ads, save searches and get alerts, follow salary and skill trends, and track your own applications.

## Stack

- **Next.js (App Router) + TypeScript** – UI and API routes
- **Redis** – response caching, rate limiting, job queues
- **PostgreSQL** – saved searches, applications, ad snapshots for trends
- **Zod** – runtime validation of external API data
- **Vitest + GitHub Actions** – tests and CI
- Planned: Prometheus metrics + Grafana dashboards

## Getting started

```bash
cp .env.example .env.local
docker compose up -d        # optional: Redis cache (the database is Neon, see below)
npm install
npm run dev                 # http://localhost:3000
npm test
```

The app works without Redis (it just skips caching). Check the `x-cache` header on `/api/search` in DevTools to see hits and misses.

### Behind a company network (HTTPS inspection)

If every search shows "Could not reach JobSearch" and the server log has `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`, your network replaces HTTPS certificates with its own. Your OS trusts that certificate, Node does not. Tell Node to use the OS certificates (Node 22.15+):

```bash
echo 'export NODE_OPTIONS=--use-system-ca' >> ~/.zshrc   # then open a new terminal
```

## Features

- **Filters:** keywords (also matches company names), several regions and cities, occupation field → group → job title, posted within 24 h / 3 / 7 / 30 days, remote only. Default: "developer" in Stockholms and Uppsala län, last 24 hours.
- **Shareable search:** filters live in the URL. The back button returns to the same search and the same scroll position.
- **Infinite scroll:** the next 20 ads load near the end of the list (JobSearch stops at offset 2,000).
- **Per ad:** company, city, "posted 3 hours ago", apply-by date, tech skill chips (keyword list in `src/lib/jobtech/skills.ts`), recruiter phone and email with Copy buttons, and the full description (HTML cleaned with sanitize-html).
- **English button** (Chrome/Edge 138+): translates headlines and opened descriptions on your own computer with Chrome's built-in Translator API.
- Visited ads have a different headline color.
- **My applications:** "Mark applied" on any ad saves it (with today's date and a copy of the ad) to your own Neon database. The My applications page lists role, company, applied date and recruiter contacts, lets you set Applied / Next steps / Gone for good, and filters by status, date and company.

### Database (application tracking)

1. Create a free project at [neon.tech](https://neon.tech) (use a personal account; the data is yours).
2. Copy the connection string (Connect → Show password → Copy) into `.env.local` as `DATABASE_URL`.
3. `npm run db:setup` creates the table. Restart `npm run dev` so it reads the new value.

Without `DATABASE_URL` the app still searches; the Applied buttons are hidden.

## Data source

Job ads come from the JobSearch API at `jobsearch.api.jobtechdev.se`, published as open data (CC0).
Location and occupation filters use concept IDs from the JobTech Taxonomy API.

## Architecture decisions

Decisions are recorded in `docs/decisions/` as short ADRs. See [ROADMAP.md](./ROADMAP.md) for the plan.
