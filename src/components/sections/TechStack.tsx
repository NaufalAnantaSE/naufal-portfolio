"use client";

import { KeyboardEvent, useRef, useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { techStackCopy } from "@/lib/copy";
import { categories, techStack } from "@/lib/data";

const tabs = [techStackCopy.overviewTab, ...categories] as const;
type StackTab = (typeof tabs)[number];

function toTabSlug(tab: string) {
  return tab
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function TechStack() {
  const [selected, setSelected] = useState<StackTab>(techStackCopy.overviewTab);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const filtered =
    selected === techStackCopy.overviewTab
      ? []
      : techStack.filter((item) => item.category === selected);

  const activeSlug = toTabSlug(selected);
  const activeTabId = `stack-tab-${activeSlug}`;
  const activePanelId = `stack-panel-${activeSlug}`;

  const activateTabAt = (nextIndex: number) => {
    const nextTab = tabs[nextIndex];
    setSelected(nextTab);
    tabRefs.current[nextIndex]?.focus({ preventScroll: true });
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      activateTabAt((index + 1) % tabs.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      activateTabAt((index - 1 + tabs.length) % tabs.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      activateTabAt(0);
    } else if (event.key === "End") {
      event.preventDefault();
      activateTabAt(tabs.length - 1);
    }
  };

  const handleCategoryInspect = (category: (typeof categories)[number]) => {
    const targetIndex = tabs.indexOf(category);
    if (targetIndex >= 0) {
      activateTabAt(targetIndex);
    } else {
      setSelected(category);
    }
  };

  return (
    <section
      id="stack"
      className="relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32"
    >
      <Reveal>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
              {techStackCopy.eyebrow}
            </div>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-4xl">
              {techStackCopy.heading}
            </h2>
          </div>

          {/* WAI-ARIA Domain Selector Tabs */}
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label={techStackCopy.tablistAriaLabel}
            aria-orientation="horizontal"
          >
            {tabs.map((tab, index) => {
              const isSelected = selected === tab;
              const slug = toTabSlug(tab);
              return (
                <button
                  key={tab}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`stack-tab-${slug}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`stack-panel-${slug}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setSelected(tab)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-1 font-mono-tech text-[11px] transition-colors duration-150 ease-out ${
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

      {/* Active Tab Panel */}
      <Reveal delay={0.06}>
        <div
          id={activePanelId}
          role="tabpanel"
          aria-labelledby={activeTabId}
          tabIndex={0}
          className="mt-10 border-t border-[var(--border-subtle)]"
        >
          {selected === techStackCopy.overviewTab ? (
            /* Default View: Compact 5-Domain Scannable Matrix */
            <div className="grid gap-8 pt-8 sm:grid-cols-2 lg:grid-cols-5">
              {categories.map((cat) => {
                const items = techStack.filter((t) => t.category === cat);
                return (
                  <div key={cat} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => handleCategoryInspect(cat)}
                      className="group flex w-full items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 text-left transition-colors duration-150 hover:border-[var(--border-strong)]"
                    >
                      <span className="min-w-0 truncate font-mono-tech text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)] transition-colors duration-150 group-hover:text-[var(--accent-bright)]">
                        {cat}
                      </span>
                      <span className="shrink-0 font-mono-tech text-[10px] text-[var(--ink-muted)]">
                        {String(items.length).padStart(2, "0")}
                      </span>
                    </button>
                    <ul className="mt-3.5 space-y-2">
                      {items.map((item) => (
                        <li
                          key={item.name}
                          className="text-sm font-medium text-[var(--ink-primary)] [overflow-wrap:anywhere]"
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
          ) : (
            /* Focused Domain View: Concise Engineering Roles for the Selected Domain */
            <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
              {filtered.map((item) => (
                <div
                  key={item.name}
                  className="flex min-w-0 flex-col gap-1 border-b border-[var(--border-subtle)] py-4"
                >
                  <div className="font-display text-sm font-semibold text-[var(--ink-primary)] [overflow-wrap:anywhere]">
                    {item.name}
                  </div>
                  <div className="text-xs leading-relaxed text-[var(--ink-secondary)] [overflow-wrap:anywhere]">
                    {item.usage}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}
