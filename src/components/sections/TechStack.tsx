"use client";

import { useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { categories, techStack } from "@/lib/data";

const filters = ["All", ...categories] as const;

export function TechStack() {
  const [active, setActive] = useState<string>("All");

  const visibleItems =
    active === "All" ? techStack : techStack.filter((item) => item.category === active);

  return (
    <section
      id="stack"
      className="section-rule relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32"
    >
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <Reveal>
          <span className="eyebrow">02 // TECHNICAL ARSENAL</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-5xl">
            Production stack &amp; tooling.
          </h2>
        </Reveal>

        <Reveal delay={0.08}>
          <p className="max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
            Every tool listed below is backed by shipped repositories, internship delivery, or
            cloud benchmark infrastructure — readable at a glance across mobile and desktop.
          </p>
        </Reveal>
      </div>

      {/* Filter Tabs with Monospace Counts */}
      <Reveal delay={0.12}>
        <div
          className="mt-8 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter technologies by domain"
        >
          {filters.map((cat) => {
            const count =
              cat === "All"
                ? techStack.length
                : techStack.filter((t) => t.category === cat).length;
            const isSelected = active === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActive(cat)}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-medium transition-all active:translate-y-px ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-white"
                    : "border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-white"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`font-mono-tech text-[10px] ${
                    isSelected ? "text-[var(--accent-bright)]" : "text-[var(--ink-muted)]"
                  }`}
                >
                  {String(count).padStart(2, "0")}
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Responsive Scannable Engineering Matrix */}
      <Reveal delay={0.16}>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <div
              key={item.name}
              className="panel group flex items-start justify-between gap-3 rounded-xl p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <h3 className="truncate text-sm font-bold text-white">{item.name}</h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {item.usage}
                </p>
              </div>
              <span className="font-mono-tech shrink-0 rounded-md border border-[var(--border-subtle)] bg-white/[0.02] px-2 py-0.5 text-[10px] text-[var(--ink-muted)]">
                {item.category.split(" ")[0]}
              </span>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
