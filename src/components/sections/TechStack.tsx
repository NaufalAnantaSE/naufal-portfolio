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
      className="section-rule relative mx-auto max-w-5xl px-5 py-20 md:px-10 md:py-28"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <Reveal>
          <span className="eyebrow">Technical Stack</span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white md:text-4xl">
            Production tools &amp; infrastructure.
          </h2>
        </Reveal>

        <Reveal delay={0.06}>
          <p className="max-w-sm text-xs leading-relaxed text-[var(--ink-secondary)] md:text-sm">
            Technologies used across shipped applications, internship work, and cloud load-testing
            benchmarks.
          </p>
        </Reveal>
      </div>

      {/* Monochrome Filter Tabs */}
      <Reveal delay={0.1}>
        <div
          className="mt-8 flex flex-wrap gap-1.5"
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
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "border-[var(--border-strong)] bg-white text-[#0b0c0e]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-white"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`font-mono-tech text-[10px] ${
                    isSelected ? "text-[#0b0c0e]/70" : "text-[var(--ink-muted)]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Clean 2-Column Hairline Specification Rows (Zero colored dots / zero bento slop) */}
      <Reveal delay={0.14}>
        <div className="mt-6 grid grid-cols-1 border-t border-[var(--border-subtle)] md:grid-cols-2 md:gap-x-10">
          {visibleItems.map((item) => (
            <div
              key={item.name}
              className="flex items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] py-3.5"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-medium text-white">{item.name}</h3>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{item.usage}</p>
              </div>
              <span className="font-mono-tech shrink-0 text-[11px] text-[var(--ink-muted)]">
                {item.category.split(" ")[0]}
              </span>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
