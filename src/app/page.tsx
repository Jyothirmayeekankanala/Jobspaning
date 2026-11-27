import { Suspense } from "react";
import { JobSearch } from "@/components/JobSearch";
import { DbNotConfigured, statusByAdId } from "@/lib/db";
import { EMPTY_TAXONOMY, getTaxonomy } from "@/lib/jobtech/taxonomy";

// Applied buttons must show the current database state, so never serve a cached page.
export const dynamic = "force-dynamic";

export default async function Home() {
  const [taxonomy, status] = await Promise.all([
    // Search still works if the Taxonomy API is down; only the filter menus are empty.
    getTaxonomy().catch((err) => {
      console.error("[taxonomy]", err);
      return EMPTY_TAXONOMY;
    }),
    // No database: hide the Applied buttons, search keeps working.
    statusByAdId().catch((err) => {
      if (!(err instanceof DbNotConfigured)) console.error("[db]", err);
      return null;
    }),
  ]);
  return (
    <main>
      <h1>Jobbspaning</h1>
      <p className="lede">Search live job ads from Arbetsförmedlingen’s Platsbanken.</p>
      {/* Suspense is required around useSearchParams in a client component. */}
      <Suspense>
        <JobSearch taxonomy={taxonomy} initialStatus={status} />
      </Suspense>
    </main>
  );
}
