export interface Filters {
  q: string;
  region: string[];
  municipality: string[];
  field: string;
  group: string;
  occupation: string; // job title (occupation-name)
  posted: string; // minutes, "" = any time
  remote: boolean;
}

// Used only when the URL has no search params, so shared links keep their own filters.
export const DEFAULTS: Filters = {
  q: "developer",
  region: ["CifL_Rzy_Mku", "zBon_eET_fFU"], // Stockholms län, Uppsala län
  municipality: [],
  field: "",
  group: "",
  occupation: "",
  posted: "1440", // last 24 hours
  remote: false,
};

export function readFilters(sp: URLSearchParams): Filters {
  if (sp.size === 0) return DEFAULTS;
  return {
    q: sp.get("q") ?? "",
    region: sp.getAll("region"),
    municipality: sp.getAll("municipality"),
    field: sp.get("field") ?? "",
    group: sp.get("group") ?? "",
    occupation: sp.get("occupation") ?? "",
    posted: sp.get("posted") ?? "",
    remote: sp.get("remote") === "true",
  };
}

/** Same key names as /api/search, so one string serves the page URL and the API call. */
export function toQuery(f: Filters): string {
  const sp = new URLSearchParams({ q: f.q });
  for (const r of f.region) sp.append("region", r);
  for (const m of f.municipality) sp.append("municipality", m);
  if (f.field) sp.set("field", f.field);
  if (f.group) sp.set("group", f.group);
  if (f.occupation) sp.set("occupation", f.occupation);
  if (f.posted) sp.set("posted", f.posted);
  if (f.remote) sp.set("remote", "true");
  return sp.toString();
}
