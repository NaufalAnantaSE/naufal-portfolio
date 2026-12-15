"use client";

import { useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { categories, techStack } from "@/lib/data";

export function TechStack() {
  const [selected, setSelected] = useState<string>("Overview");

  const filtered =
    selected === "Overview" ? [] : techStack.filter((item) => item.category === selected);

  return (
    <section
      id="stack"
      className="relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32"
    >
      <Reveal>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-4xl">
            Technical Stack
          </h2>

          {/* Compact Domain Selector */}
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Inspect stack by engineering domain"
          >
            {(["Overview", ...categories] as const).map((tab) => {
              const isSelected = selected === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelected(tab)}
                  className={`whitespace-nowrap rounded-[4px] border px-2.5 py-1 font-mono-tech text-[11px] transition-colors ${
                    isSelected
                      ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-bright)]"
                      : "border-[var(--border-subtle)] bg-transparent text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>
      </Reveal>

      {/* Default View: Compact 5-Domain Scannable Matrix (Eliminates 32-row vertical wall!) */}
      {selected === "Overview" ? (
        <Reveal delay={0.06}>
          <div className="mt-10 grid gap-8 border-t border-[var(--border-subtle)] pt-8 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((cat) => {
              const items = techStack.filter((t) => t.category === cat);
              return (
                <div key={cat} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelected(cat)}
                    className="group flex w-full items-baseline justify-between border-b border-[var(--border-subtle)] pb-2.5 text-left"
                  >
                    <span className="font-mono-tech text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)] transition-colors group-hover:text-[var(--accent-bright)]">
                      {cat}
                    </span>
                    <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                      {String(items.length).padStart(2, "0")}
                    </span>
                  </button>
                  <ul className="mt-3.5 space-y-2">
                    {items.map((item) => (
                      <li
                        key={item.name}
                        className="text-sm font-medium text-[var(--ink-primary)]"
                        title={item.usage}
                      >
                        {item.name}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Reveal>
      ) : (
        /* Focused Domain View: Concise Usage Notes for the Selected Domain */
        <div className="mt-10 grid grid-cols-1 gap-x-10 border-t border-[var(--border-subtle)] md:grid-cols-2">
          {filtered.map((item) => (
            <div
              key={item.name}
              className="flex flex-col gap-1 border-b border-[var(--border-subtle)] py-4"
            >
              <div className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                {item.name}
              </div>
              <div className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {item.usage}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
