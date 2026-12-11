"use client";

import { ArrowUpRight } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { socials, projects } from "@/lib/data";
import githubData from "@/lib/github-contributions.json";

const stats = [
  { label: "Public Repositories", value: "73" },
  { label: "Stars Earned", value: "95" },
  { label: "Contributions (1Y)", value: String(githubData?.total?.lastYear ?? 653) },
  { label: "Followers", value: "40" },
];

function ContributionGraph() {
  const days = 7;
  const contributions = (githubData?.contributions || []) as {
    date: string;
    count: number;
    level: number;
  }[];

  const colors = [
    "bg-white/[0.04]",
    "bg-zinc-700",
    "bg-zinc-500",
    "bg-zinc-300",
    "bg-white",
  ];

  return (
    <div className="overflow-x-auto pb-1">
      <div
        className="grid grid-flow-col gap-[3px]"
        style={{ gridTemplateRows: `repeat(${days}, 1fr)` }}
      >
        {contributions.map((c, i) => (
          <div
            key={i}
            className={`h-[10px] w-[10px] rounded-[2px] ${colors[Math.min(c.level, colors.length - 1)]}`}
            title={`${c.count} contributions on ${c.date}`}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
        <span>Less</span>
        {colors.map((c, i) => (
          <span key={i} className={`h-[10px] w-[10px] rounded-[2px] ${c}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}

export function GithubSection() {
  return (
    <section className="section-rule relative mx-auto max-w-5xl px-5 py-20 md:px-10 md:py-28">
      <Reveal className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">Open Source</span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white md:text-4xl">
            GitHub activity &amp; repositories.
          </h2>
        </div>

        <a
          href={socials.github}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
        >
          <Github className="h-3.5 w-3.5" />
          <span>@NaufalAnantaSE</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
        </a>
      </Reveal>

      <Reveal delay={0.06}>
        <div className="mt-8 grid grid-cols-2 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {stats.map((s) => (
            <div key={s.label} className="p-4 md:p-5">
              <div className="text-xs text-[var(--ink-muted)]">{s.label}</div>
              <div className="font-mono-tech mt-2 text-2xl font-semibold text-white">
                {s.value}
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal delay={0.12}>
        <div className="panel mt-4 rounded-xl p-5 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-medium text-[var(--ink-secondary)]">
              Contribution Graph
            </h3>
            <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
              {githubData?.total?.lastYear ?? 653} contributions in the last 12 months
            </span>
          </div>
          <ContributionGraph />
        </div>
      </Reveal>

      <Reveal delay={0.16}>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {projects.slice(0, 3).map((p) => (
            <a
              key={p.id}
              href={p.repo}
              target="_blank"
              rel="noopener noreferrer"
              className="panel group rounded-xl p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                  {p.year}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-muted)] transition-colors group-hover:text-white" />
              </div>
              <h4 className="mt-2.5 text-sm font-medium text-white">{p.title}</h4>
              <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-secondary)]">
                {p.subtitle}
              </p>
            </a>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
