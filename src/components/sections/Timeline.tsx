"use client";

import { timeline } from "@/lib/data";
import { Reveal } from "@/components/ui/Reveal";

export function Timeline() {
  return (
    <section
      id="journey"
      className="section-rule relative mx-auto max-w-5xl px-5 py-20 md:px-10 md:py-28"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <Reveal>
          <span className="eyebrow">Experience &amp; Education</span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white md:text-4xl">
            Four-year engineering progression.
          </h2>
        </Reveal>

        <Reveal delay={0.06}>
          <p className="max-w-sm text-xs leading-relaxed text-[var(--ink-secondary)] md:text-sm">
            Coursework, industry internship delivery, IEEE Xplore publication, and production
            systems.
          </p>
        </Reveal>
      </div>

      <div className="mt-10 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
        {timeline.map((item, i) => (
          <Reveal key={item.year} delay={i * 0.04}>
            <div className="grid gap-3 py-6 md:grid-cols-12 md:gap-8 md:py-7">
              <div className="md:col-span-4">
                <div className="font-mono-tech text-xs font-medium text-white">{item.year}</div>
                <div className="mt-1 text-xs text-[var(--ink-muted)]">{item.role}</div>
              </div>
              <div className="md:col-span-8">
                <h3 className="text-base font-semibold text-white md:text-lg">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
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
