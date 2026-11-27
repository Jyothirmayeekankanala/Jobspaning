"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ListedAd, ListedSearchResponse } from "@/lib/jobtech/types";
import type { Taxonomy } from "@/lib/jobtech/taxonomy";
import { MAX_LIMIT, MAX_OFFSET } from "@/lib/jobtech/client";
import { readFilters, toQuery, type Filters } from "@/lib/searchQuery";
import { timeAgo } from "@/lib/timeAgo";
import { getSvToEn, translateHtml, translateMissing, translatorApi } from "@/lib/translate";
import { STATUS_LABELS, type Status } from "@/lib/applications";
import { Contacts } from "./Contacts";
import { MultiSelect } from "./MultiSelect";

const PAGE_SIZE = 20; // the API client's default limit

// Where the user was in each search, so the back button and reload return there.
type Place = { loaded: number; y: number };
const placeKey = (query: string) => `jobbspaning:place:${query}`;
function readPlace(query: string): Place | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(placeKey(query)) ?? "null");
    return typeof v?.loaded === "number" && typeof v?.y === "number" ? v : null;
  } catch {
    return null;
  }
}
function writePlace(query: string, place: Place) {
  try {
    sessionStorage.setItem(placeKey(query), JSON.stringify(place));
  } catch {
    /* storage blocked: the list just starts at the top */
  }
}

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | {
      kind: "done";
      query: string; // the search these hits belong to
      total: number;
      hits: ListedAd[];
      cache: string | null;
      nextOffset: number;
      exhausted: boolean; // the API sent an empty page
      loadingMore: boolean;
      moreError: string | null;
    };

const POSTED = [
  { minutes: "", label: "Any time" },
  { minutes: "1440", label: "Last 24 hours" },
  { minutes: "4320", label: "Last 3 days" },
  { minutes: "10080", label: "Last 7 days" },
  { minutes: "43200", label: "Last 30 days" },
];

async function fetchPage(query: string, offset: number, signal: AbortSignal, limit = PAGE_SIZE) {
  const res = await fetch(`/api/search?${query}&offset=${offset}&limit=${limit}`, { signal });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Search failed.");
  return { data: body as ListedSearchResponse, cache: res.headers.get("x-cache") };
}

export function JobSearch({
  taxonomy,
  initialStatus,
}: {
  taxonomy: Taxonomy;
  initialStatus: Record<string, Status> | null; // null: tracking is not set up, so no buttons
}) {
  const router = useRouter();
  // The URL is the source of truth, so links can be shared and the back button works.
  const query = toQuery(readFilters(useSearchParams()));
  const [draft, setDraft] = useState<Filters>(() => readFilters(new URLSearchParams(query)));
  const [state, setState] = useState<State>({ kind: "loading" });
  const controller = useRef<AbortController | null>(null);
  const sentinel = useRef<HTMLButtonElement>(null);

  const [canTranslate, setCanTranslate] = useState(false);
  const [english, setEnglish] = useState(false);
  const [translated, setTranslated] = useState<Record<string, string>>({});
  const [langStatus, setLangStatus] = useState<string | null>(null);
  const cache = useRef<Record<string, string>>({});
  const hits = state.kind === "done" ? state.hits : null;

  // Applied tracking: the button updates at once and rolls back if the save fails.
  const [tracked, setTracked] = useState<Record<string, Status>>(initialStatus ?? {});
  const [trackError, setTrackError] = useState<{ adId: string; message: string } | null>(null);
  async function toggleApplied(adId: string) {
    const current = tracked[adId];
    if (current && !confirm("Remove from My applications?")) return;
    const setFor = (status: Status | undefined) =>
      setTracked((t) => {
        const next = { ...t };
        if (status) next[adId] = status;
        else delete next[adId];
        return next;
      });
    setFor(current ? undefined : "applied");
    setTrackError(null);
    const res = await fetch(
      current ? `/api/applications/${adId}` : "/api/applications",
      current
        ? { method: "DELETE" }
        : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ adId }) },
    ).catch(() => null);
    if (!res?.ok) {
      setFor(current);
      const body = await res?.json().catch(() => null);
      setTrackError({ adId, message: body?.error ?? "Could not save. Try again." });
    }
  }

  // Checked after mount so server and client render the same HTML first.
  useEffect(() => setCanTranslate(!!translatorApi()), []);

  function showEnglish() {
    setEnglish(true);
    getSvToEn().catch(() => {}); // start inside the click; the effect below reports errors
  }

  useEffect(() => {
    if (!english || !hits) return;
    let cancelled = false;
    setLangStatus("Translating…");
    getSvToEn()
      .then((t) => translateMissing(hits.map((h) => h.headline), cache.current, (s) => t.translate(s)))
      .then((added) => {
        if (cancelled) return;
        cache.current = { ...cache.current, ...added };
        setTranslated(cache.current);
        setLangStatus(null);
      })
      .catch(() => {
        if (cancelled) return;
        setEnglish(false);
        setLangStatus("English translation is not available in this browser.");
      });
    return () => {
      cancelled = true;
    };
  }, [english, hits]);

  // Descriptions are translated only when opened with English on (not all at once).
  const [openDesc, setOpenDesc] = useState<Set<string>>(() => new Set());
  const [descEn, setDescEn] = useState<Record<string, string>>({});
  const descBusy = useRef(new Set<string>());
  useEffect(() => {
    if (!english || !hits) return;
    for (const ad of hits) {
      if (!openDesc.has(ad.id) || ad.id in descEn || descBusy.current.has(ad.id)) continue;
      descBusy.current.add(ad.id);
      getSvToEn()
        .then((t) => translateHtml(ad.descriptionHtml, (s) => t.translate(s)))
        .then((html) => setDescEn((d) => ({ ...d, [ad.id]: html })))
        .catch(() => {}) // the headline effect already reports a missing translator
        .finally(() => descBusy.current.delete(ad.id));
    }
  }, [english, hits, openDesc, descEn]);

  function toggleDesc(id: string, open: boolean) {
    setOpenDesc((s) => {
      const next = new Set(s);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  // New URL (first load, a search, or the back button): reset the form and load the first page,
  // or as many ads as were loaded last time, then scroll back to the same place.
  const restoreY = useRef<number | null>(null);
  useEffect(() => {
    setDraft(readFilters(new URLSearchParams(query)));
    controller.current?.abort();
    const c = (controller.current = new AbortController());
    const place = readPlace(query);
    // shortcut: restores at most 100 ads, load the rest by scrolling; loop pages if users go deeper.
    const limit = Math.min(Math.max(place?.loaded ?? PAGE_SIZE, PAGE_SIZE), MAX_LIMIT);
    setState({ kind: "loading" });
    fetchPage(query, 0, c.signal, limit)
      .then(({ data, cache }) => {
        restoreY.current = place?.y ?? null;
        setState({
          kind: "done",
          query,
          total: data.total.value,
          hits: data.hits,
          cache,
          nextOffset: limit,
          exhausted: data.hits.length === 0,
          loadingMore: false,
          moreError: null,
        });
      })
      .catch((e: Error) => {
        if (!c.signal.aborted) setState({ kind: "error", message: e.message });
      });
    return () => c.abort();
  }, [query]);

  useEffect(() => {
    if (!hits || restoreY.current === null) return;
    const y = restoreY.current;
    restoreY.current = null;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, [hits]);

  // Remember the place while scrolling. Only for hits that belong to the current URL,
  // so the jump to the top after a new search is not saved under the new query.
  const place = useRef<{ query: string; loaded: number } | null>(null);
  place.current = state.kind === "done" && state.query === query ? { query, loaded: state.nextOffset } : null;
  const savePlace = () => {
    if (place.current) writePlace(place.current.query, { loaded: place.current.loaded, y: window.scrollY });
  };
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(savePlace, 200);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const hasMore =
    state.kind === "done" && !state.exhausted && state.nextOffset < state.total && state.nextOffset <= MAX_OFFSET;

  async function loadMore() {
    const c = controller.current;
    if (state.kind !== "done" || state.loadingMore || !hasMore || !c) return;
    setState({ ...state, loadingMore: true, moreError: null });
    try {
      const { data } = await fetchPage(query, state.nextOffset, c.signal);
      setState((s) => {
        if (s.kind !== "done") return s;
        // Ads can shift between pages while new ones are published, so skip ones already shown.
        const seen = new Set(s.hits.map((h) => h.id));
        return {
          ...s,
          total: data.total.value,
          hits: [...s.hits, ...data.hits.filter((h) => !seen.has(h.id))],
          nextOffset: s.nextOffset + PAGE_SIZE,
          exhausted: data.hits.length === 0,
          loadingMore: false,
        };
      });
    } catch (e) {
      if (c.signal.aborted) return;
      setState((s) => (s.kind === "done" ? { ...s, loadingMore: false, moreError: (e as Error).message } : s));
    }
  }

  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;

  // Load the next page when the "Load more" button comes near the screen.
  // Re-created after each page, so it fires again if the button is still in view.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && loadMoreRef.current(), {
      rootMargin: "400px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, hits?.length]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    savePlace(); // the scroll timer may not have fired yet
    router.push(`/?${toQuery(draft)}`);
  }

  const selectedRegions = taxonomy.regions.filter((r) => draft.region.includes(r.id));

  function setRegions(region: string[]) {
    // Drop picked cities whose region is no longer picked.
    const cities = new Set(taxonomy.regions.filter((r) => region.includes(r.id)).flatMap((r) => r.municipalities.map((m) => m.id)));
    setDraft({ ...draft, region, municipality: draft.municipality.filter((m) => cities.has(m)) });
  }

  const field = taxonomy.fields.find((f) => f.id === draft.field);
  const group = field?.groups.find((g) => g.id === draft.group);

  return (
    <>
      {canTranslate && (
        <div className="lang-toggle" role="group" aria-label="Language of job ads">
          {langStatus && <span className="status">{langStatus}</span>}
          <button type="button" aria-pressed={!english} onClick={() => setEnglish(false)}>Original</button>
          <button type="button" aria-pressed={english} onClick={showEnglish}>English</button>
        </div>
      )}
      <form onSubmit={onSubmit} role="search">
        <input
          id="q"
          type="search"
          aria-label="Search job ads"
          value={draft.q}
          onChange={(e) => setDraft({ ...draft, q: e.target.value })}
          placeholder="developer, react, IKEA…"
        />
        <MultiSelect
          label="Regions"
          allLabel="All of Sweden"
          groups={[{ options: taxonomy.regions }]}
          selected={draft.region}
          onChange={setRegions}
        />
        {selectedRegions.length > 0 && (
          <MultiSelect
            label="Cities"
            allLabel="All cities"
            groups={selectedRegions.map((r) => ({ label: r.label, options: r.municipalities }))}
            selected={draft.municipality}
            onChange={(municipality) => setDraft({ ...draft, municipality })}
          />
        )}
        <select
          aria-label="Occupation field"
          value={draft.field}
          onChange={(e) => setDraft({ ...draft, field: e.target.value, group: "", occupation: "" })}
        >
          <option value="">All fields</option>
          {taxonomy.fields.map((f) => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </select>
        {field && (
          <select
            aria-label="Occupation group"
            value={draft.group}
            onChange={(e) => setDraft({ ...draft, group: e.target.value, occupation: "" })}
          >
            <option value="">All groups</option>
            {field.groups.map((g) => (
              <option key={g.id} value={g.id}>{g.label}</option>
            ))}
          </select>
        )}
        {group && (
          <select aria-label="Job title" value={draft.occupation} onChange={(e) => setDraft({ ...draft, occupation: e.target.value })}>
            <option value="">All job titles</option>
            {group.names.map((n) => (
              <option key={n.id} value={n.id}>{n.label}</option>
            ))}
          </select>
        )}
        <select aria-label="Posted" value={draft.posted} onChange={(e) => setDraft({ ...draft, posted: e.target.value })}>
          {POSTED.map((p) => (
            <option key={p.label} value={p.minutes}>{p.label}</option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={draft.remote} onChange={(e) => setDraft({ ...draft, remote: e.target.checked })} /> Remote only
        </label>
        <button type="submit">Search ads</button>
      </form>

      {state.kind === "loading" && <p className="status">Searching Platsbanken…</p>}
      {state.kind === "error" && <p className="status" role="alert">{state.message}</p>}
      {state.kind === "done" && (
        <>
          <p className="status">
            {state.total.toLocaleString("sv-SE")} ads found{state.cache === "HIT" ? " (from cache)" : ""}
          </p>
          {state.hits.length === 0 ? (
            <p>No ads match that search. Try a broader word or turn off remote only.</p>
          ) : (
            <ul className="results">
              {state.hits.map((ad) => {
                const status = tracked[ad.id];
                return (
                  <li key={ad.id} className={status ? "tracked" : undefined}>
                    <div className="row">
                      <a href={ad.webpage_url ?? "#"} target="_blank" rel="noreferrer">
                        {english ? (translated[ad.headline] ?? ad.headline) : ad.headline}
                      </a>
                      {ad.employer?.name && <span className="company">{ad.employer.name}</span>}
                    </div>
                    <div className="meta">
                      {[
                        ad.workplace_address?.municipality,
                        ad.publication_date && timeAgo(ad.publication_date),
                        ad.application_deadline && `apply by ${ad.application_deadline.slice(0, 10)}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      {initialStatus && (
                        <button
                          type="button"
                          className="track"
                          aria-pressed={!!status}
                          onClick={() => toggleApplied(ad.id)}
                          title={status ? "Click to remove from My applications" : undefined}
                        >
                          {status ? `✓ ${STATUS_LABELS[status]}` : "Mark applied"}
                        </button>
                      )}
                    </div>
                    {trackError?.adId === ad.id && <p className="status" role="alert">{trackError.message}</p>}
                    {ad.skills.length > 0 && (
                      <ul className="skills" aria-label="Skills">
                        {ad.skills.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    )}
                    <Contacts contacts={ad.application_contacts} />
                    {ad.descriptionHtml && (
                      <details className="description" onToggle={(e) => toggleDesc(ad.id, e.currentTarget.open)}>
                        <summary>Show description</summary>
                        {english && openDesc.has(ad.id) && !descEn[ad.id] && <p className="status">Translating…</p>}
                        {/* Cleaned on the server by sanitize-html (enrich.ts); translateHtml escapes its output again. */}
                        <div dangerouslySetInnerHTML={{ __html: (english && descEn[ad.id]) || ad.descriptionHtml }} />
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {hasMore && (
            <button ref={sentinel} type="button" className="load-more" onClick={loadMore} disabled={state.loadingMore}>
              {state.loadingMore ? "Loading…" : "Load more"}
            </button>
          )}
          {state.moreError && <p className="status" role="alert">{state.moreError}</p>}
          {!hasMore && state.hits.length > 0 && (
            <p className="status">
              {state.total > state.hits.length && state.nextOffset > MAX_OFFSET
                ? `Only the first ${(MAX_OFFSET + PAGE_SIZE).toLocaleString("sv-SE")} ads can be shown. Narrow your search.`
                : `That is all ${state.hits.length.toLocaleString("sv-SE")} ads.`}
            </p>
          )}
        </>
      )}
    </>
  );
}
