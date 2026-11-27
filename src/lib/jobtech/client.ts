import { JobAdSchema, SearchResponseSchema, type JobAd, type SearchParams, type SearchResponse } from "./types";

const DEFAULT_BASE = "https://jobsearch.api.jobtechdev.se";
// JobSearch stops paginating past a fixed offset, so clamp instead of failing later.
export const MAX_OFFSET = 2000;
export const MAX_LIMIT = 100;

export function buildSearchUrl(params: SearchParams, base = DEFAULT_BASE): URL {
  const url = new URL("/search", base);
  const set = (key: string, value: string | number | boolean | undefined) => {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  };
  set("q", params.q?.trim());
  for (const m of params.municipality ?? []) url.searchParams.append("municipality", m);
  for (const r of params.region ?? []) url.searchParams.append("region", r);
  set("occupation-field", params.occupationField);
  set("occupation-group", params.occupationGroup);
  set("occupation-name", params.occupationName);
  if (params.remote) set("remote", true);
  set("published-after", params.publishedAfter);
  set("limit", Math.min(params.limit ?? 20, MAX_LIMIT));
  set("offset", Math.min(Math.max(params.offset ?? 0, 0), MAX_OFFSET));
  return url;
}

export class JobTechError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "JobTechError";
  }
}

export async function searchAds(
  params: SearchParams,
  opts: { baseUrl?: string; fetchImpl?: typeof fetch; signal?: AbortSignal } = {},
): Promise<SearchResponse> {
  const url = buildSearchUrl(params, opts.baseUrl ?? process.env.JOBTECH_BASE_URL ?? DEFAULT_BASE);
  const res = await (opts.fetchImpl ?? fetch)(url, {
    headers: { accept: "application/json" },
    signal: opts.signal,
  });
  if (!res.ok) throw new JobTechError(`JobSearch returned ${res.status}`, res.status);

  const parsed = SearchResponseSchema.safeParse(await res.json());
  if (!parsed.success) throw new JobTechError(`Unexpected response shape: ${parsed.error.message}`);
  return parsed.data;
}

/** One ad by id. `null` when JobSearch does not have it (removed or wrong id). */
export async function getAd(id: string, opts: { baseUrl?: string; fetchImpl?: typeof fetch } = {}): Promise<JobAd | null> {
  const base = opts.baseUrl ?? process.env.JOBTECH_BASE_URL ?? DEFAULT_BASE;
  const res = await (opts.fetchImpl ?? fetch)(new URL(`/ad/${encodeURIComponent(id)}`, base), {
    headers: { accept: "application/json" },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new JobTechError(`JobSearch returned ${res.status}`, res.status);
  const parsed = JobAdSchema.safeParse(await res.json());
  if (!parsed.success) throw new JobTechError(`Unexpected ad shape: ${parsed.error.message}`);
  return parsed.data;
}
