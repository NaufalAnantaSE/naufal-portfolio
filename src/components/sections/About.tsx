"use client";

import { ArrowUpRight, FileText } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { socials } from "@/lib/data";

const credentials = [
  { label: "Degree", value: "B.Eng. in Software Engineering (S.Kom.), Telkom University · GPA 3.52/4.00" },
  { label: "Internship", value: "Web Developer Intern, PT Ardata Digital Asia (Jul – Oct 2025)" },
  { label: "English (EPrT®)", value: "Score 473 · Valid through November 2027" },
];

export function About() {
  return (
    <section
      id="about"
      className="section-rule relative mx-auto max-w-5xl px-5 py-20 md:px-10 md:py-28"
    >
      <div className="grid items-start gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Reveal>
            <span className="eyebrow">Profile</span>
            <h2 className="mt-3 text-2xl font-semibold leading-[1.18] tracking-tight text-white md:text-4xl">
              Backend systems, transactional web apps, and empirical performance work.
            </h2>
          </Reveal>

          <Reveal delay={0.06}>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
              <p>
                I&apos;m <strong className="font-medium text-white">Naufal Ananta</strong>, a
                Software Engineering graduate from Telkom University Purwokerto (Thesis Grade A). My
                work centers on TypeScript backends (NestJS, Express), full-stack web interfaces
                (Next.js, Vue 3), Python services (FastAPI), and containerized infrastructure.
              </p>
              <p>
                During my internship at PT Ardata Digital Asia, I built and maintained modules on
                the Eduline educational platform and tracked down a payload serialization bug that
                had been causing mobile client force-closes. My undergraduate microservice study was
                presented at the 10th ICITISEE 2026 and indexed in{" "}
                <a
                  href={socials.ieee}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
                >
                  IEEE Xplore
                </a>
                .
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <dl className="mt-8 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {credentials.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <dt className="font-mono-tech shrink-0 text-xs text-[var(--ink-muted)]">
                    {item.label}
                  </dt>
                  <dd className="text-xs text-[var(--ink-primary)] sm:text-right sm:text-sm">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={socials.cv}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-[#0b0c0e] transition-colors hover:bg-zinc-200"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Download CV — EN (PDF)</span>
              </a>
              <a
                href={socials.cvId}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-2.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
              >
                <span>CV Bahasa Indonesia (PDF)</span>
              </a>
            </div>
          </Reveal>
        </div>

        {/* Right Monochrome Publication Dossier */}
        <div className="lg:col-span-5">
          <Reveal delay={0.1}>
            <div className="panel rounded-xl p-6">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3.5">
                <div>
                  <div className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                    IEEE Xplore &middot; #11804203
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    10th ICITISEE 2026 &middot; First Author &amp; Presenter
                  </div>
                </div>
                <span className="font-mono-tech rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] text-[var(--ink-secondary)]">
                  Published
                </span>
              </div>

              <h3 className="mt-4 text-base font-semibold leading-snug text-white">
                Comparative Analysis of REST API and gRPC Performance on NestJS Framework-Based
                Micro-Service Architecture
              </h3>

              <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Co-sponsored by IEEE Indonesia Section (Yogyakarta, Nov 5, 2026). Evaluated on AWS
                EC2 with K6, Prometheus, and Grafana across 1 KB–1 MB payloads and 50–200 VUs.
              </p>

              <dl className="mt-5 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">Load Test Matrix</dt>
                  <dd className="font-mono-tech font-medium text-white">144 K6 Runs</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">Peak gRPC Throughput</dt>
                  <dd className="font-mono-tech font-medium text-white">+45.9% (1 MB / 100 VU)</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--ink-muted)]">HTTP/2 HoL Blocking</dt>
                  <dd className="font-mono-tech font-medium text-white">100 KB Threshold</dd>
                </div>
              </dl>

              <a
                href={socials.ieee}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs font-medium text-white transition-colors hover:border-[var(--border-strong)]"
              >
                <span>Read Proceeding on IEEE Xplore</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
