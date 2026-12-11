"use client";

import { GitFork, Star, Users, BookOpen, ArrowUpRight } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { socials, projects } from "@/lib/data";
import githubData from "@/lib/github-contributions.json";

const stats = [
  { icon: BookOpen, label: "Public Repositories", value: "73" },
  { icon: Star, label: "Stars Earned", value: "95" },
  { icon: GitFork, label: "Total Forks", value: "1" },
  { icon: Users, label: "Followers", value: "40" },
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
    "bg-[#172554]",
    "bg-[#1d4ed8]",
    "bg-[#3b82f6]",
    "bg-[#60a5fa]",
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
            className={`h-[10px] w-[10px] rounded-[2px] ${colors[Math.min(c.level, colors.length - 1)]} transition-transform hover:scale-125`}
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
    <section className="section-rule relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32">
      <Reveal className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div>
          <span className="eyebrow">05 // OPEN SOURCE &amp; ACTIVITY</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-5xl">
            Built &amp; verified in public.
          </h2>
        </div>

        <a
          href={socials.github}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--surface-1)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
        >
          <Github className="h-4 w-4" />
          <span>@NaufalAnantaSE</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
        </a>
      </Reveal>

      <Reveal delay={0.08}>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="panel rounded-xl p-5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  {s.label}
                </span>
                <s.icon className="h-4 w-4 text-[var(--accent-bright)]" />
              </div>
              <div className="font-mono-tech mt-3 text-3xl font-bold text-white">
                {s.value}
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal delay={0.14}>
        <div className="panel-elevated mt-4 rounded-2xl p-5 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono-tech text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              CONTRIBUTION ACTIVITY
            </h3>
            <span className="font-mono-tech text-xs text-[var(--ink-secondary)]">
              <strong className="text-white">{githubData?.total?.lastYear ?? 653}</strong>{" "}
              contributions in the last year
            </span>
          </div>
          <ContributionGraph />
        </div>
      </Reveal>

      <Reveal delay={0.2}>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {projects.slice(0, 3).map((p) => (
            <a
              key={p.id}
              href={p.repo}
              target="_blank"
              rel="noopener noreferrer"
              className="panel group rounded-xl p-5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-bright)]" />
                  {p.year}
                </span>
                <Github className="h-4 w-4 text-[var(--ink-muted)] transition-colors group-hover:text-white" />
              </div>
              <h4 className="mt-3 text-sm font-bold text-white">{p.title}</h4>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {p.subtitle}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {p.tech.slice(0, 3).map((t) => (
                  <span
                    key={t}
                    className="font-mono-tech rounded-md border border-[var(--border-subtle)] bg-white/[0.02] px-2 py-0.5 text-[10px] text-[var(--ink-secondary)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </a>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
