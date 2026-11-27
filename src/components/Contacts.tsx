"use client";

import { useState } from "react";
import type { Contact } from "@/lib/applications";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button type="button" className="copy" onClick={copy} aria-label={`Copy ${value}`}>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

/** Recruiter name, phone and email with Copy buttons. Renders nothing when there is no phone or email. */
export function Contacts({ contacts, empty = null }: { contacts: Contact[] | null | undefined; empty?: React.ReactNode }) {
  const list = (contacts ?? []).filter((c) => c.telephone || c.email);
  if (list.length === 0) return <>{empty}</>;
  return (
    <ul className="contacts meta">
      {list.map((c, i) => (
        <li key={i}>
          {c.name && <>{c.name} · </>}
          {c.telephone && (
            <>
              <a href={`tel:${c.telephone}`}>{c.telephone}</a>
              <CopyButton value={c.telephone} />
            </>
          )}
          {c.telephone && c.email && " · "}
          {c.email && (
            <>
              <a href={`mailto:${c.email}`}>{c.email}</a>
              <CopyButton value={c.email} />
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
