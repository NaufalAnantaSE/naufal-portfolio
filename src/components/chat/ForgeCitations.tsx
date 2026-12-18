"use client";

import { ArrowUpRight } from "lucide-react";

export interface ForgeCitation {
  docId: string;
  title: string;
  sourceLabel: string;
  sourceUrl: string;
  sectionHeading?: string;
}

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

export function ForgeCitations({
  citations,
}: {
  citations: readonly ForgeCitation[];
}) {
  if (!citations.length) return null;

  const seen = new Set<string>();
  const unique: ForgeCitation[] = [];
  for (const item of citations) {
    const key = `${item.docId}::${item.sourceUrl}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
  }

  if (!unique.length) return null;

  return (
    <div
      aria-label="Verified source citations"
      className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tech text-[11px] leading-snug"
    >
      <span aria-hidden="true" className="select-none text-[#71717a]">
        ↳ refs:
      </span>
      {unique.map((citation) => {
        const label = citation.sourceLabel || citation.title || citation.docId;
        const tooltip = citation.sectionHeading
          ? `${citation.title} — ${citation.sectionHeading}`
          : citation.title || label;
        const safeUrl = isSafeHttpUrl(citation.sourceUrl)
          ? citation.sourceUrl.trim()
          : null;

        if (!safeUrl) {
          return (
            <span
              key={`${citation.docId}-${label}`}
              title={tooltip}
              className="inline-flex max-w-full items-center gap-0.5 text-[#a1a1aa]"
            >
              <span className="truncate">[{label}]</span>
            </span>
          );
        }

        return (
          <a
            key={`${citation.docId}-${safeUrl}`}
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={tooltip}
            aria-label={`Open verified source ${label} in a new tab`}
            className="group inline-flex max-w-full items-center gap-0.5 text-[#a1a1aa] underline decoration-white/15 underline-offset-4 transition-colors duration-150 hover:text-[#facc15] hover:decoration-[#ea580c]"
          >
            <span className="truncate">[{label}</span>
            <ArrowUpRight
              aria-hidden="true"
              className="h-3 w-3 shrink-0 text-[#ea580c] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#facc15]"
            />
            <span aria-hidden="true">]</span>
          </a>
        );
      })}
    </div>
  );
}
