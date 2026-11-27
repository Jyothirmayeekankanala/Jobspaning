# ADR-002: Neon Postgres with raw SQL (no ORM yet)

- Status: accepted
- Date: 2026-11-18

## Context
Milestone 2 starts with one feature that needs storage: tracking job applications (applied date, status, a copy of the ad). Requirements:
- The data belongs to the owner personally and must outlive any one laptop or employer account.
- Free.
- Must work from a company network that inspects HTTPS and may block the Postgres port 5432.

The roadmap asked to choose between Drizzle and Prisma.

## Decision
- **Neon** free Postgres, under the owner's personal account. Region eu-central-1.
- **`@neondatabase/serverless`** HTTP driver. Queries go over HTTPS (port 443), which works on the company network (with `NODE_OPTIONS=--use-system-ca`).
- **Raw SQL**, no ORM: one table in `db/schema.sql`, applied with `npm run db:setup` (idempotent `CREATE TABLE IF NOT EXISTS`). Queries live in `src/lib/db.ts` and use the driver's tagged template, so values are always sent as parameters.
- The API stores a copy of the ad (headline, company, URL, contacts, sanitized description), fetched and cleaned on the server. The browser sends only the ad id.

## Consequences
Easier:
- No ORM, no generated client, no migration tool to learn for one table.
- Works from anywhere with HTTPS, including serverless hosting later.

Harder:
- No typed schema: row types in `db.ts` are written by hand and can drift from `schema.sql`.
- Schema changes need hand-written `ALTER TABLE` statements; there is no migration history.
- Neon free tier limits (storage, compute hours) apply; fine for one person.

Revisit when:
- a second or third table arrives (saved searches, notes, users after auth): adopt Drizzle (closest to SQL, small runtime) with real migrations,
- the schema needs its first change that is not a new table.
