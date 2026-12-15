"use client";

import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { socials } from "@/lib/data";

const credentials = [
  {
    label: "Education",
    value: "B.Eng. Software Engineering (S.Kom.), Telkom University · GPA 3.52/4.00",
  },
  {
    label: "Internship",
    value: "Web Developer Intern, PT Ardata Digital Asia (Jul – Oct 2025)",
  },
  {
    label: "English (EPrT®)",
    value: "Score 473 · Valid through November 2027",
  },
];

export function About() {
  return (
    <section
      id="about"
      className="relative border-y border-[var(--border-subtle)] bg-[var(--surface-1)]"
    >
      <div className="mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Narrative Monograph */}
          <div className="lg:col-span-6">
            <Reveal>
              <h2 className="font-display text-3xl font-semibold leading-[1.08] tracking-tight text-[var(--ink-primary)] md:text-4xl">
                Engineering for correctness under load
              </h2>
            </Reveal>

            <Reveal delay={0.05}>
              <div className="mt-6 max-w-[62ch] space-y-4 text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
                <p>
                  I graduated in Software Engineering from Telkom University Purwokerto (Thesis
                  Grade A). Most of my work sits in TypeScript backends (NestJS, Express), full-stack
                  interfaces (Next.js, Vue 3), Python services (FastAPI), and Dockerized deployment
                  pipelines.
                </p>
                <p>
                  At PT Ardata Digital Asia, I built modules on the Eduline platform and isolated a
                  payload serialization defect that had been triggering mobile force-closes. My
                  undergraduate microservice benchmark was presented at the 10th ICITISEE 2026 and
                  indexed in IEEE Xplore.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <dl className="mt-8 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {credentials.map((item) => (
                  <div
                    key={item.label}
                    className="grid gap-1 py-3.5 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                  >
                    <dt className="font-mono-tech text-xs text-[var(--ink-muted)] sm:col-span-4">
                      {item.label}
                    </dt>
                    <dd className="text-xs text-[var(--ink-primary)] sm:col-span-8 sm:text-sm">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          {/* Right IEEE Xplore Proceeding Dossier (Smoked-glass architectural index plate) */}
          <div className="lg:col-span-6">
            <Reveal delay={0.08}>
              <div className="glass-plate border-t-2 border-t-[var(--accent-mid)] p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4 font-mono-tech text-xs">
                  <span className="text-[var(--accent-bright)]">IEEE XPLORE &middot; #11804203</span>
                  <span className="text-[var(--ink-muted)]">10th ICITISEE 2026</span>
                </div>

                <h3 className="font-display mt-5 text-lg font-semibold leading-snug text-[var(--ink-primary)] md:text-xl">
                  Comparative Analysis of REST API and gRPC Performance on NestJS Framework-Based
                  Micro-Service Architecture
                </h3>

                <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)] md:text-sm">
                  First Author &amp; Conference Presenter &middot; Co-sponsored by IEEE Indonesia
                  Section (Yogyakarta, Nov 5, 2026). Evaluated on AWS EC2 using K6, Prometheus, and
                  Grafana across 1 KB–1 MB payloads and 50–200 virtual users.
                </p>

                <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-[var(--border-subtle)] py-4">
                  <div>
                    <dd className="font-display text-lg font-semibold text-[var(--ink-primary)] md:text-xl">
                      144
                    </dd>
                    <dt className="mt-0.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
                      K6 Load Runs
                    </dt>
                  </div>
                  <div>
                    <dd className="font-display text-lg font-semibold text-[var(--accent-bright)] md:text-xl">
                      +45.9%
                    </dd>
                    <dt className="mt-0.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
                      Peak gRPC RPS
                    </dt>
                  </div>
                  <div>
                    <dd className="font-display text-lg font-semibold text-[var(--ink-primary)] md:text-xl">
                      100 KB
                    </dd>
                    <dt className="mt-0.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
                      HoL Tipping Pt
                    </dt>
                  </div>
                </dl>

                <a
                  href={socials.ieee}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 font-mono-tech text-xs font-medium text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-bright)]"
                >
                  <span>Read Proceeding on IEEE Xplore</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
