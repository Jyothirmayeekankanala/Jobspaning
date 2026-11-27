// Shared by the server (db.ts, API routes) and the browser (tables and buttons).

export const STATUSES = ["applied", "next_steps", "gone"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABELS: Record<Status, string> = {
  applied: "Applied",
  next_steps: "Next steps",
  gone: "Gone for good",
};

export interface Contact {
  name?: string | null;
  email?: string | null;
  telephone?: string | null;
}

export interface Application {
  adId: string;
  headline: string;
  employer: string | null;
  url: string | null;
  contacts: Contact[];
  descriptionHtml: string;
  status: Status;
  appliedAt: string; // ISO timestamp
}

/** Local calendar day as YYYY-MM-DD (the sv-SE format), to compare with <input type="date"> values. */
export const localDay = (iso: string) => new Date(iso).toLocaleDateString("sv-SE");

export interface ApplicationFilters {
  status: Status | "";
  from: string; // YYYY-MM-DD or ""
  to: string; // YYYY-MM-DD or "", inclusive
  company: string;
}

/** Every filter except status, so the status tabs can show counts for the same rows. */
export function filterExceptStatus(rows: Application[], f: Omit<ApplicationFilters, "status">): Application[] {
  return rows.filter((r) => {
    const day = localDay(r.appliedAt);
    return (!f.from || day >= f.from) && (!f.to || day <= f.to) && (!f.company || r.employer === f.company);
  });
}

export function filterApplications(rows: Application[], f: ApplicationFilters): Application[] {
  return filterExceptStatus(rows, f).filter((r) => !f.status || r.status === f.status);
}

export function countByStatus(rows: Application[]): Record<Status, number> {
  const counts = { applied: 0, next_steps: 0, gone: 0 };
  for (const r of rows) counts[r.status]++;
  return counts;
}
