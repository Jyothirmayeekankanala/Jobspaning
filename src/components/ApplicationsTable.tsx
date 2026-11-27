"use client";

import { Fragment, useState } from "react";
import {
  countByStatus,
  filterApplications,
  filterExceptStatus,
  localDay,
  STATUS_LABELS,
  STATUSES,
  type Application,
  type ApplicationFilters,
  type Status,
} from "@/lib/applications";
import { Contacts } from "./Contacts";

export function ApplicationsTable({ initial }: { initial: Application[] }) {
  const [rows, setRows] = useState(initial);
  const [f, setF] = useState<ApplicationFilters>({ status: "", from: "", to: "", company: "" });
  const [error, setError] = useState<string | null>(null);

  // Tab counts follow the date and company filters, so the numbers match the table.
  const counts = countByStatus(filterExceptStatus(rows, f));
  const shown = filterApplications(rows, f);
  const companies = Object.entries(
    rows.reduce<Record<string, number>>((acc, r) => {
      if (r.employer) acc[r.employer] = (acc[r.employer] ?? 0) + 1;
      return acc;
    }, {}),
  ).sort(([a], [b]) => a.localeCompare(b, "sv"));

  async function changeStatus(adId: string, status: Status) {
    const before = rows.find((r) => r.adId === adId)?.status;
    if (!before || before === status) return;
    const setFor = (s: Status) => setRows((rs) => rs.map((r) => (r.adId === adId ? { ...r, status: s } : r)));
    setFor(status); // update at once, roll back if the save fails
    setError(null);
    const res = await fetch(`/api/applications/${adId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    }).catch(() => null);
    if (!res?.ok) {
      setFor(before);
      const body = await res?.json().catch(() => null);
      setError(body?.error ?? "Could not save the status. Try again.");
    }
  }

  if (rows.length === 0) return <p>No applications yet. Mark ads as applied on the Search page.</p>;

  return (
    <>
      <div className="app-filters">
        <div className="tabs" role="group" aria-label="Filter by status">
          <button type="button" aria-pressed={f.status === ""} onClick={() => setF({ ...f, status: "" })}>
            All ({counts.applied + counts.next_steps + counts.gone})
          </button>
          {STATUSES.map((s) => (
            <button key={s} type="button" aria-pressed={f.status === s} onClick={() => setF({ ...f, status: s })}>
              {STATUS_LABELS[s]} ({counts[s]})
            </button>
          ))}
        </div>
        <label>
          Applied from <input type="date" value={f.from} max={f.to || undefined} onChange={(e) => setF({ ...f, from: e.target.value })} />
        </label>
        <label>
          to <input type="date" value={f.to} min={f.from || undefined} onChange={(e) => setF({ ...f, to: e.target.value })} />
        </label>
        <select aria-label="Company" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })}>
          <option value="">All companies</option>
          {companies.map(([name, n]) => (
            <option key={name} value={name}>
              {name} ({n})
            </option>
          ))}
        </select>
      </div>
      {error && <p className="status" role="alert">{error}</p>}

      {shown.length === 0 ? (
        <p className="status">No applications match these filters.</p>
      ) : (
        <div className="table-wrap">
          <table className="apps">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Company</th>
                <th scope="col">Applied</th>
                <th scope="col">Recruiter</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <Fragment key={r.adId}>
                  <tr className={`status-${r.status}`}>
                    <td>
                      {r.url ? (
                        <a className="role" href={r.url} target="_blank" rel="noreferrer">
                          {r.headline}
                        </a>
                      ) : (
                        r.headline
                      )}
                    </td>
                    <td>{r.employer ?? "–"}</td>
                    <td className="nowrap">{localDay(r.appliedAt)}</td>
                    <td>
                      <Contacts contacts={r.contacts} empty="–" />
                    </td>
                    <td>
                      <div className="status-buttons" role="group" aria-label={`Status for ${r.headline}`}>
                        {STATUSES.map((s) => (
                          <button
                            key={s}
                            type="button"
                            className={`s-${s}`}
                            aria-pressed={r.status === s}
                            onClick={() => changeStatus(r.adId, s)}
                          >
                            {STATUS_LABELS[s]}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                  {r.descriptionHtml && (
                    <tr className="desc-row">
                      <td colSpan={5}>
                        <details className="description">
                          <summary>Show description</summary>
                          {/* Saved after sanitize-html cleaned it on the server (api/applications). */}
                          <div dangerouslySetInnerHTML={{ __html: r.descriptionHtml }} />
                        </details>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
