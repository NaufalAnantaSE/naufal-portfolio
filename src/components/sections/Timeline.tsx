"use client";

import { timeline } from "@/lib/data";
import { Reveal } from "@/components/ui/Reveal";

export function Timeline() {
  // Reverse chronological order: most recent (2026 IEEE + Graduation, 2025 Internship) first!
  const chronological = [...timeline].reverse();

  return (
    <section
      id="journey"
      className="section-rule relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32"
    >
      <Reveal>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-4xl">
          Experience &amp; Education
        </h2>
      </Reveal>

      <div className="mt-10 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
        {chronological.map((item, i) => (
          <Reveal key={item.year} delay={i * 0.04}>
            <div className="grid gap-3 py-7 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-3">
                <div className="font-mono-tech text-xs font-medium text-[var(--accent-bright)]">
                  {item.year}
                </div>
                <div className="mt-1 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {item.role}
                </div>
              </div>
              <div className="md:col-span-9">
                <h3 className="font-display text-base font-semibold text-[var(--ink-primary)] md:text-lg">
                  {item.title}
                </h3>
                <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
