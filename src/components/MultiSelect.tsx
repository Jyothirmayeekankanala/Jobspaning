"use client";

import { useEffect, useRef } from "react";
import type { Option } from "@/lib/jobtech/taxonomy";

/** Checkbox dropdown on a native <details>. Options can be grouped (cities under their region). */
export function MultiSelect({
  label,
  allLabel,
  groups,
  selected,
  onChange,
}: {
  label: string;
  allLabel: string;
  groups: { label?: string; options: Option[] }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const all = groups.flatMap((g) => g.options);
  const picked = all.filter((o) => selected.includes(o.id));
  const summary =
    picked.length === 0 ? allLabel : picked.length <= 2 ? picked.map((o) => o.label).join(", ") : `${picked.length} ${label.toLowerCase()}`;

  // <details> does not close by itself on an outside click or Escape.
  useEffect(() => {
    const close = (e: Event) => {
      const d = menu.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) {
        d.open = false;
        if (e instanceof KeyboardEvent) d.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  function toggle(id: string) {
    const next = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id];
    // Keep option order so the same choice gives the same URL (and the same cache key).
    onChange(all.map((o) => o.id).filter((o) => next.includes(o)));
  }

  return (
    <details className="multi" ref={menu}>
      <summary aria-label={`${label}: ${summary}`}>{summary}</summary>
      <fieldset>
        <legend className="visually-hidden">{label}</legend>
        <button type="button" className="clear" onClick={() => onChange([])}>
          {allLabel}
        </button>
        {groups.map((g, i) => (
          <div key={g.label ?? i}>
            {g.label && <div className="group-label">{g.label}</div>}
            {g.options.map((o) => (
              <label key={o.id}>
                <input type="checkbox" checked={selected.includes(o.id)} onChange={() => toggle(o.id)} /> {o.label}
              </label>
            ))}
          </div>
        ))}
      </fieldset>
    </details>
  );
}
