"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { githubCopy } from "@/lib/copy";
import { socials } from "@/lib/data";
import githubData from "@/lib/github-contributions.json";

const stats = [
  {
    label: githubCopy.statLabels.repositories,
    value: githubCopy.staticStats.repositories,
  },
  {
    label: githubCopy.statLabels.stars,
    value: githubCopy.staticStats.stars,
  },
  {
    label: githubCopy.statLabels.contributions,
    value: String(githubData?.total?.lastYear ?? githubCopy.fallbackContributions),
  },
  {
    label: githubCopy.statLabels.followers,
    value: githubCopy.staticStats.followers,
  },
];

const HEAT_VARS = [
  "var(--heat-0)",
  "var(--heat-1)",
  "var(--heat-2)",
  "var(--heat-3)",
  "var(--heat-4)",
] as const;

type ContributionDay = {
  date: string;
  count: number;
  level: number;
};

function ContributionGraph() {
  const days = 7;
  const contributions = (githubData?.contributions || []) as ContributionDay[];
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const updateEdges = () => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      const nextLeft = el.scrollLeft > 4;
      const nextRight = maxScroll > 4 && el.scrollLeft < maxScroll - 4;
      setEdges((prev) =>
        prev.left === nextLeft && prev.right === nextRight
          ? prev
          : { left: nextLeft, right: nextRight }
      );
    };

    const resizeObserver = new ResizeObserver(updateEdges);
    resizeObserver.observe(el);
    el.addEventListener("scroll", updateEdges, { passive: true });

    return () => {
      resizeObserver.disconnect();
      el.removeEventListener("scroll", updateEdges);
    };
  }, []);

  return (
    <div className="min-w-0">
      <div className="relative">
        {/* Left obsidian edge-fade when scrolled past start */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-8 transition-opacity duration-150 ${
            edges.left ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background: "linear-gradient(to right, var(--paper) 15%, transparent)",
          }}
        />

        {/* Right obsidian edge-fade signaling horizontal scroll on narrow viewports */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-10 transition-opacity duration-150 ${
            edges.right ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background: "linear-gradient(to left, var(--paper) 20%, transparent)",
          }}
        />

        <div
          ref={scrollRef}
          tabIndex={0}
          role="region"
          aria-label="52-week GitHub contribution heatmap, horizontally scrollable"
          className="overflow-x-auto pb-2"
        >
          <div
            className="grid w-max grid-flow-col gap-[2px]"
            style={{ gridTemplateRows: `repeat(${days}, 1fr)` }}
          >
            {contributions.map((c, i) => (
              <div
                key={c.date || i}
                className="h-[8.5px] w-[8.5px] rounded-[1.5px]"
                style={{
                  backgroundColor:
                    HEAT_VARS[Math.min(c.level, HEAT_VARS.length - 1)],
                }}
                title={`${c.count} contributions on ${c.date}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-[var(--ink-muted)]">
        <span>{githubCopy.graphCaption}</span>
        <div className="flex items-center gap-1.5">
          <span>{githubCopy.legend.less}</span>
          {HEAT_VARS.map((bg, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="h-[8.5px] w-[8.5px] rounded-[1.5px]"
              style={{ backgroundColor: bg }}
            />
          ))}
          <span>{githubCopy.legend.more}</span>
        </div>
      </div>
    </div>
  );
}

export function GithubSection() {
  return (
    <section
      id="opensource"
      className="relative border-t border-[var(--border-subtle)] bg-[var(--surface-1)]"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 md:px-10 md:py-24">
        <Reveal>
          <div className="grid items-end gap-8 lg:grid-cols-12">
            {/* Oversized Tabular Proof Numbers (5 cols) */}
            <div className="min-w-0 lg:col-span-5">
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                {githubCopy.eyebrow}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-3xl">
                  {githubCopy.heading}
                </h2>
                <a
                  href={socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono-tech text-xs text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--accent-bright)]"
                >
                  <Github aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{githubCopy.handle}</span>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--border-subtle)] pt-6">
                {stats.map((s) => (
                  <div key={s.label} className="flex min-w-0 flex-col-reverse justify-end">
                    <dt className="mt-0.5 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      {s.label}
                    </dt>
                    <dd className="font-display text-3xl font-semibold tracking-tight text-[var(--ink-primary)] [font-variant-numeric:tabular-nums]">
                      {s.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Twilight Forge 52-Week Contribution Heatmap (7 cols, sharp 0px obsidian frame) */}
            <div className="min-w-0 border border-[var(--border-subtle)] bg-[var(--paper)] p-5 lg:col-span-7">
              <ContributionGraph />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
