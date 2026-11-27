// Server only: it reads DATABASE_URL. Import it from server components and API routes, never from "use client" files.
import { neon } from "@neondatabase/serverless";
import type { Application, Contact, Status } from "./applications";

const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;

export class DbNotConfigured extends Error {
  constructor() {
    super("DATABASE_URL is not set");
  }
}

function db() {
  if (!sql) throw new DbNotConfigured();
  return sql;
}

type Row = {
  ad_id: string;
  headline: string;
  employer: string | null;
  url: string | null;
  contacts: Contact[];
  description_html: string;
  status: Status;
  applied_at: string | Date;
};

const toApplication = (r: Row): Application => ({
  adId: r.ad_id,
  headline: r.headline,
  employer: r.employer,
  url: r.url,
  contacts: r.contacts,
  descriptionHtml: r.description_html,
  status: r.status,
  appliedAt: new Date(r.applied_at).toISOString(),
});

export async function listApplications(): Promise<Application[]> {
  const rows = (await db()`SELECT * FROM applications ORDER BY applied_at DESC`) as Row[];
  return rows.map(toApplication);
}

/** adId → status, for the buttons on the search page. */
export async function statusByAdId(): Promise<Record<string, Status>> {
  const rows = (await db()`SELECT ad_id, status FROM applications`) as Pick<Row, "ad_id" | "status">[];
  return Object.fromEntries(rows.map((r) => [r.ad_id, r.status]));
}

/** Saves the ad as applied. If it is already saved, returns the saved row unchanged (keeps its status and date). */
export async function insertApplication(a: Omit<Application, "status" | "appliedAt">): Promise<Application> {
  const rows = (await db()`
    INSERT INTO applications (ad_id, headline, employer, url, contacts, description_html)
    VALUES (${a.adId}, ${a.headline}, ${a.employer}, ${a.url}, ${JSON.stringify(a.contacts)}::jsonb, ${a.descriptionHtml})
    ON CONFLICT (ad_id) DO UPDATE SET ad_id = applications.ad_id
    RETURNING *`) as Row[];
  return toApplication(rows[0]!);
}

export async function setStatus(adId: string, status: Status): Promise<Application | null> {
  const rows = (await db()`UPDATE applications SET status = ${status} WHERE ad_id = ${adId} RETURNING *`) as Row[];
  return rows[0] ? toApplication(rows[0]) : null;
}

export async function deleteApplication(adId: string): Promise<boolean> {
  const rows = await db()`DELETE FROM applications WHERE ad_id = ${adId} RETURNING ad_id`;
  return rows.length > 0;
}
