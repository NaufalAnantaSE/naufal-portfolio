"use client";

import { ArrowUpRight } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import {
  LondriTopologyDiagram,
  GrpcTufteChart,
  QrisWireSpec,
} from "@/components/visualizers";
import { projectsCopy } from "@/lib/copy";
import { projects } from "@/lib/data";

export function Projects() {
  const [londri, benchmark, qris] = projects;

  return (
    <section
      id="work"
      className="section-rule relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32"
    >
      <Reveal>
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-5xl">
            {projectsCopy.heading}
          </h2>
          <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
            {projectsCopy.countLabel}
          </span>
        </div>
      </Reveal>

      {/* FEATURED FLAGSHIP 01: Full-Width Asymmetric 5 / 7 Case Study */}
      <Reveal delay={0.05}>
        <article className="grid items-center gap-10 border-b border-[var(--border-subtle)] py-14 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-5">
            <div className="font-mono-tech text-xs text-[var(--accent-bright)]">
              {projectsCopy.featured.eyebrowPrefix} &middot; {londri.year}
            </div>
            <h3 className="font-display mt-3 text-2xl font-semibold tracking-tight text-[var(--ink-primary)] [overflow-wrap:anywhere] md:text-3xl">
              {londri.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] [overflow-wrap:anywhere]">
              {londri.description}
            </p>

            {/* Unboxed Typographic Spec Row */}
            <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-[var(--border-subtle)] py-4 sm:gap-4">
              {londri.metrics.map((m) => (
                <div key={m.label} className="flex min-w-0 flex-col-reverse justify-end">
                  <dt className="mt-0.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
                    {m.label}
                  </dt>
                  <dd className="font-display text-sm font-semibold leading-snug text-[var(--ink-primary)] [font-variant-numeric:tabular-nums] [overflow-wrap:anywhere] md:text-base">
                    {m.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 font-mono-tech text-[11px] text-[var(--ink-muted)] [overflow-wrap:anywhere]">
              {londri.tech.join(" / ")}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {londri.demo && (
                <a
                  href={londri.demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary px-4 py-2 text-xs"
                >
                  <span>{londri.demoLabel ?? projectsCopy.featured.demoFallbackLabel}</span>
                  <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              )}
              <a
                href={londri.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary px-4 py-2 text-xs"
              >
                <Github aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{projectsCopy.featured.repoLabel}</span>
              </a>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <LondriTopologyDiagram />
          </div>
        </article>
      </Reveal>

      {/* PAIRED SYSTEMS 02 & 03: Asymmetric 7 / 5 Editorial Split */}
      <div className="grid gap-12 pt-14 lg:grid-cols-12 lg:gap-12">
        {/* 02: REST vs gRPC IEEE Xplore Benchmark */}
        <Reveal delay={0.08} className="min-w-0 lg:col-span-7">
          <article className="glass-plate flex h-full flex-col justify-between p-6 md:p-8">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-xs">
                <span className="text-[var(--accent-bright)]">
                  {projectsCopy.benchmark.eyebrow}
                </span>
                <span className="text-[var(--ink-muted)]">{benchmark.year}</span>
              </div>
              <h3 className="font-display mt-3 text-xl font-semibold tracking-tight text-[var(--ink-primary)] [overflow-wrap:anywhere] md:text-2xl">
                {benchmark.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] [overflow-wrap:anywhere]">
                {benchmark.description}
              </p>

              <GrpcTufteChart />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
              <span className="min-w-0 font-mono-tech text-[11px] text-[var(--ink-muted)] [overflow-wrap:anywhere]">
                {projectsCopy.benchmark.stackLine}
              </span>
              <div className="flex shrink-0 items-center gap-4 text-xs font-medium">
                {benchmark.demo && (
                  <a
                    href={benchmark.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 whitespace-nowrap text-[var(--accent-bright)] transition-colors duration-150 hover:text-[var(--ink-primary)]"
                  >
                    <span>{projectsCopy.benchmark.paperLabel}</span>
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                )}
                <a
                  href={benchmark.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 whitespace-nowrap text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-primary)]"
                >
                  <Github aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{projectsCopy.benchmark.sourceLabel}</span>
                </a>
              </div>
            </div>
          </article>
        </Reveal>

        {/* 03: Dynamic QRIS EMVCo Gateway */}
        <Reveal delay={0.12} className="min-w-0 lg:col-span-5">
          <article className="flex h-full flex-col justify-between border border-[var(--border-subtle)] bg-[var(--paper)] p-6 md:p-8">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-xs">
                <span className="text-[var(--ink-secondary)]">
                  {projectsCopy.qris.eyebrow}
                </span>
                <span className="text-[var(--ink-muted)]">{qris.year}</span>
              </div>
              <h3 className="font-display mt-3 text-xl font-semibold tracking-tight text-[var(--ink-primary)] [overflow-wrap:anywhere] md:text-2xl">
                {qris.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] [overflow-wrap:anywhere]">
                {qris.description}
              </p>

              <QrisWireSpec />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
              <span className="min-w-0 font-mono-tech text-[11px] text-[var(--ink-muted)] [overflow-wrap:anywhere]">
                {projectsCopy.qris.stackLine}
              </span>
              <a
                href={qris.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:text-[var(--accent-bright)]"
              >
                <Github aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{projectsCopy.qris.repoLabel}</span>
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}
