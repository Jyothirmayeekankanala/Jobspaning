import { z } from "zod";

const TAXONOMY_URL = "https://taxonomy.api.jobtechdev.se/v1/taxonomy/graphql";
const SWEDEN = "i46j_HmG_v64";
const QUERY = `{
  sweden: concepts(type: "country", id: ["${SWEDEN}"]) {
    regions: narrower(type: "region") { id preferred_label municipalities: narrower(type: "municipality") { id preferred_label } }
  }
  fields: concepts(type: "occupation-field") {
    id preferred_label
    groups: narrower(type: "ssyk-level-4") { id preferred_label names: narrower(type: "occupation-name") { id preferred_label } }
  }
}`;

const Concept = z.object({ id: z.string(), preferred_label: z.string() });
const ResponseSchema = z.object({
  data: z.object({
    sweden: z.array(z.object({ regions: z.array(Concept.extend({ municipalities: z.array(Concept) })) })),
    fields: z.array(Concept.extend({ groups: z.array(Concept.extend({ names: z.array(Concept) })) })),
  }),
});

export interface Option {
  id: string;
  label: string;
}
export interface Taxonomy {
  regions: (Option & { municipalities: Option[] })[];
  fields: (Option & { groups: (Option & { names: Option[] })[] })[];
}

export const EMPTY_TAXONOMY: Taxonomy = { regions: [], fields: [] };

const toOption = (c: z.infer<typeof Concept>): Option => ({ id: c.id, label: c.preferred_label });
const byLabel = (a: Option, b: Option) => a.label.localeCompare(b.label, "sv");

export async function getTaxonomy(opts: { fetchImpl?: typeof fetch } = {}): Promise<Taxonomy> {
  const url = new URL(TAXONOMY_URL);
  url.searchParams.set("query", QUERY);
  // Region, city and occupation names almost never change, so Next's data cache keeps them for a day.
  const res = await (opts.fetchImpl ?? fetch)(url, { headers: { accept: "application/json" }, next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`Taxonomy returned ${res.status}`);
  const { data } = ResponseSchema.parse(await res.json());
  return {
    regions: (data.sweden[0]?.regions ?? [])
      .map((r) => ({ ...toOption(r), municipalities: r.municipalities.map(toOption).sort(byLabel) }))
      .sort(byLabel),
    fields: data.fields
      .map((f) => ({
        ...toOption(f),
        groups: f.groups.map((g) => ({ ...toOption(g), names: g.names.map(toOption).sort(byLabel) })).sort(byLabel),
      }))
      .sort(byLabel),
  };
}

/**
 * JobSearch OR-s region and city filters. So for each chosen region, picked cities inside it
 * replace the whole region; regions without picked cities are sent whole.
 */
export function locationParams(regions: string[], cities: string[], taxonomy: Taxonomy) {
  if (cities.length === 0) return { region: regions, municipality: [] };
  // Without the Taxonomy we cannot tell which region a city is in, so the cities win.
  if (taxonomy.regions.length === 0) return { region: [], municipality: cities };
  const picked = new Set(cities);
  const hasPickedCity = (id: string) =>
    taxonomy.regions.find((r) => r.id === id)?.municipalities.some((m) => picked.has(m.id)) ?? false;
  return { region: regions.filter((id) => !hasPickedCity(id)), municipality: cities };
}
