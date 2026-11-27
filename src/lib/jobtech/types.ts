import { z } from "zod";

// The API returns many more fields; we validate only what we use and let the rest pass through.
const label = z.object({ label: z.string().nullish() }).passthrough().nullish();

export const JobAdSchema = z
  .object({
    id: z.string(),
    headline: z.string(),
    webpage_url: z.string().nullish(),
    publication_date: z.string().nullish(),
    application_deadline: z.string().nullish(),
    salary_description: z.string().nullish(),
    employer: z.object({ name: z.string().nullish() }).passthrough().nullish(),
    occupation: label,
    working_hours_type: label,
    workplace_address: z
      .object({
        municipality: z.string().nullish(),
        region: z.string().nullish(),
      })
      .passthrough()
      .nullish(),
    description: z
      .object({ text: z.string().nullish(), text_formatted: z.string().nullish() })
      .passthrough()
      .nullish(),
    application_contacts: z
      .array(
        z
          .object({ name: z.string().nullish(), email: z.string().nullish(), telephone: z.string().nullish() })
          .passthrough(),
      )
      .nullish(),
  })
  .passthrough();

export const SearchResponseSchema = z
  .object({
    total: z.object({ value: z.number() }),
    hits: z.array(JobAdSchema),
  })
  .passthrough();

export type JobAd = z.infer<typeof JobAdSchema>;
export type SearchResponse = z.infer<typeof SearchResponseSchema>;

/** What /api/search sends to the browser: raw description replaced by skills and cleaned HTML. */
// Not Omit<>: the passthrough index signature makes Omit drop every named field.
export type ListedAd = JobAd & { description?: undefined; skills: string[]; descriptionHtml: string };
export type ListedSearchResponse = { total: { value: number }; hits: ListedAd[] };

export interface SearchParams {
  q?: string;
  // Taxonomy concept ids. JobSearch OR-s all location params, and all occupation params.
  municipality?: string[];
  region?: string[];
  occupationField?: string;
  occupationGroup?: string;
  occupationName?: string;
  remote?: boolean;
  publishedAfter?: number; // minutes
  limit?: number;
  offset?: number;
}
