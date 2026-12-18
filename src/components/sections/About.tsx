"use client";

import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { aboutCopy } from "@/lib/copy";
import { socials } from "@/lib/data";

export function About() {
  const { ieeeDossier } = aboutCopy;

  return (
    <section
      id="about"
      className="relative border-y border-[var(--border-subtle)] bg-[var(--surface-1)]"
    >
      <div className="mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Narrative Monograph (6 cols) */}
          <div className="min-w-0 lg:col-span-6">
            <Reveal>
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                {aboutCopy.eyebrow}
              </div>
              <h2 className="font-display mt-3 text-3xl font-semibold leading-[1.08] tracking-tight text-[var(--ink-primary)] md:text-4xl">
                {aboutCopy.heading}
              </h2>
            </Reveal>

            <Reveal delay={0.05}>
              <div className="mt-6 max-w-[62ch] space-y-4 text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
                {aboutCopy.paragraphs.map((paragraph, index) => (
                  <p key={index} className="[overflow-wrap:anywhere]">
                    {paragraph}
                  </p>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <dl className="mt-8 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {aboutCopy.credentials.map((item) => (
                  <div
                    key={item.label}
                    className="grid gap-1 py-3.5 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                  >
                    <dt className="min-w-0 font-mono-tech text-xs text-[var(--ink-muted)] sm:col-span-4">
                      {item.label}
                    </dt>
                    <dd className="min-w-0 text-xs text-[var(--ink-primary)] [overflow-wrap:anywhere] sm:col-span-8 sm:text-sm">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          {/* Right IEEE Xplore Proceeding Dossier (6 cols — obsidian glass plate with Molten Orange top rule) */}
          <div className="min-w-0 lg:col-span-6">
            <Reveal delay={0.08}>
              <div className="glass-plate border-t-2 border-t-[var(--accent-mid)] p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4 font-mono-tech text-xs">
                  <span className="text-[var(--accent-bright)]">{ieeeDossier.badge}</span>
                  <span className="text-[var(--ink-muted)]">{ieeeDossier.venue}</span>
                </div>

                <h3 className="font-display mt-5 text-lg font-semibold leading-snug text-[var(--ink-primary)] [overflow-wrap:anywhere] md:text-xl">
                  {ieeeDossier.title}
                </h3>

                <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)] [overflow-wrap:anywhere] md:text-sm">
                  {ieeeDossier.summary}
                </p>

                <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-[var(--border-subtle)] py-4 sm:gap-4">
                  {ieeeDossier.metrics.map((metric) => (
                    <div key={metric.label} className="flex min-w-0 flex-col-reverse justify-end">
                      <dt className="mt-0.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
                        {metric.label}
                      </dt>
                      <dd
                        className={`font-display text-lg font-semibold [font-variant-numeric:tabular-nums] md:text-xl ${
                          metric.highlight
                            ? "text-[var(--accent-bright)]"
                            : "text-[var(--ink-primary)]"
                        }`}
                      >
                        {metric.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <a
                  href={socials.ieee}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 font-mono-tech text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:text-[var(--accent-bright)]"
                >
                  <span>{ieeeDossier.ctaLabel}</span>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
