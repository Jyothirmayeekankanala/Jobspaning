import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { searchAds, JobTechError, MAX_LIMIT } from "@/lib/jobtech/client";
import { cached } from "@/lib/cache";
import { enrichAd } from "@/lib/jobtech/enrich";
import { EMPTY_TAXONOMY, getTaxonomy, locationParams } from "@/lib/jobtech/taxonomy";
import type { ListedSearchResponse } from "@/lib/jobtech/types";

const conceptId = z.string().regex(/^\w{4}_\w{3}_\w{3}$/, "Not a Taxonomy concept id");

const QuerySchema = z.object({
  q: z.string().max(200).optional(),
  remote: z.enum(["true", "false"]).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).optional(),
  region: z.array(conceptId).max(25),
  municipality: z.array(conceptId).max(300),
  field: conceptId.optional(),
  group: conceptId.optional(),
  occupation: conceptId.optional(),
  posted: z.coerce.number().int().positive().max(43200).optional(), // minutes, max 30 days
});

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  // fromEntries keeps only the last value, so read the repeated keys on their own.
  const parsed = QuerySchema.safeParse({
    ...Object.fromEntries(sp),
    region: sp.getAll("region"),
    municipality: sp.getAll("municipality"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query", details: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;
  const taxonomy = d.municipality.length
    ? await getTaxonomy().catch((err) => {
        console.error("[api/search] taxonomy", err);
        return EMPTY_TAXONOMY;
      })
    : EMPTY_TAXONOMY;
  const params = {
    q: d.q,
    remote: d.remote === "true",
    offset: d.offset,
    limit: d.limit,
    ...locationParams(d.region, d.municipality, taxonomy),
    // JobSearch OR-s the occupation levels too, so send only the most specific one.
    ...(d.occupation
      ? { occupationName: d.occupation }
      : d.group
        ? { occupationGroup: d.group }
        : { occupationField: d.field }),
    publishedAfter: d.posted,
  };
  const ttl = Number(process.env.SEARCH_CACHE_TTL ?? 300);

  try {
    // v2: cached values now hold enriched hits; old raw entries must not be served.
    const { value, hit } = await cached(`search:v2:${JSON.stringify(params)}`, ttl, async (): Promise<ListedSearchResponse> => {
      const res = await searchAds(params);
      return { ...res, hits: res.hits.map(enrichAd) };
    });
    return NextResponse.json(value, { headers: { "x-cache": hit ? "HIT" : "MISS" } });
  } catch (err) {
    console.error("[api/search]", err);
    const status = err instanceof JobTechError && err.status ? 502 : 500;
    return NextResponse.json({ error: "Could not reach JobSearch. Try again in a moment." }, { status });
  }
}
