"use client";

import { ArrowUpRight } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { socials } from "@/lib/data";
import githubData from "@/lib/github-contributions.json";

const stats = [
  { label: "Repositories", value: "73" },
  { label: "Stars", value: "95" },
  { label: "Commits (12M)", value: String(githubData?.total?.lastYear ?? 653) },
  { label: "Followers", value: "40" },
];

const HEAT_VARS = [
  "var(--heat-0)",
  "var(--heat-1)",
  "var(--heat-2)",
  "var(--heat-3)",
  "var(--heat-4)",
];

function ContributionGraph() {
  const days = 7;
  const contributions = (githubData?.contributions || []) as {
    date: string;
    count: number;
    level: number;
  }[];

  return (
    <div className="overflow-x-auto pb-1">
      <div
        className="grid grid-flow-col gap-[2px]"
        style={{ gridTemplateRows: `repeat(${days}, 1fr)` }}
      >
        {contributions.map((c, i) => (
          <div
            key={i}
            className="h-[8.5px] w-[8.5px] rounded-[1.5px]"
            style={{ backgroundColor: HEAT_VARS[Math.min(c.level, HEAT_VARS.length - 1)] }}
            title={`${c.count} contributions on ${c.date}`}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between font-mono-tech text-[10px] text-[var(--ink-muted)]">
        <span>Last 12 months &middot; Public GitHub Graph</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {HEAT_VARS.map((bg, i) => (
            <span
              key={i}
              className="h-[8.5px] w-[8.5px] rounded-[1.5px]"
              style={{ backgroundColor: bg }}
            />
          ))}
          <span>More</span>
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
            {/* Oversized Tabular Proof Numbers */}
            <div className="lg:col-span-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-3xl">
                  Open Source
                </h2>
                <a
                  href={socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono-tech text-xs text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-bright)]"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span>@NaufalAnantaSE</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--border-subtle)] pt-6">
                {stats.map((s) => (
                  <div key={s.label}>
                    <dd className="font-display text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
                      {s.value}
                    </dd>
                    <dt className="mt-0.5 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      {s.label}
                    </dt>
                  </div>
                ))}
              </dl>
            </div>

            {/* Signal-Amber Contribution Heatmap */}
            <div className="min-w-0 border border-[var(--border-subtle)] bg-[var(--paper)] p-5 lg:col-span-7">
              <ContributionGraph />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
