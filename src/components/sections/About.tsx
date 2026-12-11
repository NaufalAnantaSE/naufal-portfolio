"use client";

import { ArrowUpRight, Award, Briefcase, GraduationCap, FileText } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { socials } from "@/lib/data";

export function About() {
  return (
    <section
      id="about"
      className="section-rule relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32"
    >
      <div className="grid items-start gap-12 lg:grid-cols-12">
        {/* Left Editorial Narrative (7 cols) */}
        <div className="lg:col-span-7">
          <Reveal>
            <span className="eyebrow">01 // ENGINEER PROFILE</span>
            <h2 className="mt-3 text-3xl font-bold leading-[1.1] tracking-tight text-white md:text-5xl">
              Backend rigor, full-stack execution, empirical proof.
            </h2>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="mt-6 max-w-[62ch] text-base leading-relaxed text-[var(--ink-secondary)] md:text-lg">
              I&apos;m <strong className="font-semibold text-white">Naufal Ananta, S.Kom.</strong> —
              a Software Engineering graduate from{" "}
              <span className="text-white">Telkom University Purwokerto</span> (GPA{" "}
              <span className="font-mono-tech text-white">3.52/4.00</span>, Thesis Grade A). I design
              and ship backend APIs, multi-role transactional applications, and containerized
              microservice architectures across{" "}
              <span className="text-white">TypeScript (NestJS, Express, Next.js, Vue 3)</span> and{" "}
              <span className="text-white">Python (FastAPI)</span>.
            </p>
            <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-[var(--ink-secondary)] md:text-lg">
              During my internship at <span className="text-white">PT Ardata Digital Asia</span>, I
              maintained production modules on the Eduline platform and resolved critical API
              serialization bugs causing mobile client force-closes. My undergraduate microservice
              research was presented at the{" "}
              <span className="text-white">10th ICITISEE 2026</span> and published in{" "}
              <a
                href={socials.ieee}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[var(--accent-bright)] underline decoration-[var(--accent)]/40 underline-offset-4 transition-colors hover:text-white"
              >
                IEEE Xplore
              </a>
              .
            </p>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={socials.cv}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[var(--accent-bright)] active:translate-y-px"
              >
                <FileText className="h-4 w-4" />
                <span>Download CV — EN (PDF)</span>
              </a>
              <a
                href={socials.cvId}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--surface-1)] px-5 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-2)] active:translate-y-px"
              >
                <span>CV Bahasa Indonesia (PDF)</span>
              </a>
            </div>
          </Reveal>

          {/* Key Credential Strip */}
          <Reveal delay={0.22}>
            <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  icon: GraduationCap,
                  k: "EDUCATION",
                  v: "S.Kom. · GPA 3.52",
                  sub: "Telkom University (2026)",
                },
                {
                  icon: Briefcase,
                  k: "EXPERIENCE",
                  v: "PT Ardata Digital",
                  sub: "Web Developer Intern",
                },
                {
                  icon: Award,
                  k: "ENGLISH (EPrT®)",
                  v: "Score 473",
                  sub: "Valid through Nov 2027",
                },
              ].map((item) => (
                <div key={item.k} className="panel rounded-xl p-4">
                  <div className="flex items-center gap-2 text-[var(--ink-muted)]">
                    <item.icon className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
                    <span className="font-mono-tech text-[10px] tracking-widest">{item.k}</span>
                  </div>
                  <div className="mt-2 text-sm font-bold text-white">{item.v}</div>
                  <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">{item.sub}</div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* Right IEEE Xplore Research Dossier Card (5 cols — replaces decorative 3D floating primitives) */}
        <div className="lg:col-span-5">
          <Reveal delay={0.14}>
            <SpotlightCard className="panel-elevated rounded-2xl p-6 md:p-7">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--signal-amber)]">
                    IEEE XPLORE // DOC #11804203
                  </span>
                  <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    10th ICITISEE 2026 &middot; First Author &amp; Presenter
                  </div>
                </div>
                <span className="font-mono-tech rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300">
                  INDEXED
                </span>
              </div>

              <h3 className="mt-4 text-lg font-bold leading-snug text-white">
                Comparative Analysis of REST API and gRPC Performance on NestJS Framework-Based
                Micro-Service Architecture
              </h3>

              <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Co-sponsored by IEEE Indonesia Section (Yogyakarta, Nov 5, 2026). Quantitative cloud
                load-testing across 1 KB–1 MB payloads and 50–200 concurrent virtual users on AWS
                EC2.
              </p>

              <div className="mt-5 space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[#0b0e15] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--ink-secondary)]">Test Matrix (K6 on AWS EC2)</span>
                  <span className="font-mono-tech font-semibold text-white">144 Iterations</span>
                </div>
                <div className="h-px bg-[var(--border-subtle)]" />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--ink-secondary)]">Peak gRPC Throughput Gain</span>
                  <span className="font-mono-tech font-semibold text-[var(--signal-emerald)]">
                    +45.9% (1 MB / 100 VU)
                  </span>
                </div>
                <div className="h-px bg-[var(--border-subtle)]" />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--ink-secondary)]">HTTP/2 HoL Blocking Tipping Pt</span>
                  <span className="font-mono-tech font-semibold text-[var(--signal-amber)]">
                    100 KB Payload
                  </span>
                </div>
              </div>

              <a
                href={socials.ieee}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex w-full items-center justify-between rounded-xl border border-[var(--border-strong)] bg-white/[0.03] px-4 py-3 text-xs font-semibold text-white transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                <span>View Proceeding on IEEE Xplore</span>
                <ArrowUpRight className="h-4 w-4 text-[var(--accent-bright)]" />
              </a>
            </SpotlightCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
