import type { Metadata } from "next";
import { ApplicationsTable } from "@/components/ApplicationsTable";
import { DbNotConfigured, listApplications } from "@/lib/db";

export const metadata: Metadata = { title: "My applications · Jobbspaning" };
// Always read the latest rows from the database.
export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  const rows = await listApplications().catch((err) => {
    if (err instanceof DbNotConfigured) return null;
    console.error("[db]", err);
    throw err; // shows Next's error page instead of an empty list that looks like lost data
  });
  return (
    <main className="wide">
      <h1>My applications</h1>
      {rows === null ? (
        <p className="status">Application tracking is not set up. Add DATABASE_URL to .env.local and run npm run db:setup.</p>
      ) : (
        <ApplicationsTable initial={rows} />
      )}
    </main>
  );
}
