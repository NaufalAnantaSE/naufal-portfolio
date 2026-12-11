"use client";

import { ExternalLink, ArrowRight, CheckCircle2, Layers, Cpu, ShieldCheck } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { projects, type Project } from "@/lib/data";
import { Reveal } from "@/components/ui/Reveal";
import { SpotlightCard } from "@/components/ui/SpotlightCard";

function LondriTopologyDiagram() {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[#0b0e15] p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-bright)]">
          SYSTEM TOPOLOGY // 3-APP SUITE
        </span>
        <span className="font-mono-tech text-[10px] text-[var(--signal-emerald)]">
          PRODUCTION LIVE
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3">
          <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">CLIENT 01 // WEB</div>
          <div className="mt-1 text-xs font-bold text-white">Next.js Superadmin</div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
            Cash vs. Accrual ledger, 31-day closing charts
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3">
          <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">CLIENT 02 // ANDROID</div>
          <div className="mt-1 text-xs font-bold text-white">Ionic Vue + Capacitor</div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
            Mobile-first cashier POS &amp; receipt ops
          </div>
        </div>
      </div>

      <div className="my-2 flex items-center justify-center gap-2 text-[var(--ink-muted)]">
        <span className="h-px flex-1 bg-[var(--border-subtle)]" />
        <span className="font-mono-tech text-[10px] text-[var(--accent-bright)]">
          HTTPS / JWT + RBAC / OpenAPI
        </span>
        <span className="h-px flex-1 bg-[var(--border-subtle)]" />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3">
          <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-[var(--accent-bright)]">
            <Layers className="h-3 w-3" /> CORE API
          </div>
          <div className="mt-1 text-xs font-bold text-white">Express 5 + Prisma ORM</div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
            Net settlement, deposit isolation &amp; audit
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3">
          <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">DATA LAYER</div>
          <div className="mt-1 text-xs font-bold text-white">Neon PostgreSQL</div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
            ACID transactions &amp; indexed rollups
          </div>
        </div>
      </div>
    </div>
  );
}

function GrpcBenchmarkDiagram() {
  const rows = [
    { label: "gRPC (HTTP/2 + Protobuf)", pct: 100, note: "+45.9% peak RPS", tone: "bg-[var(--signal-emerald)]" },
    { label: "REST API (HTTP/1.1 + JSON)", pct: 68, note: "Baseline (1 MB / 100 VU)", tone: "bg-[var(--accent)]" },
  ];

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[#0b0e15] p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--signal-amber)]">
          EMPIRICAL BENCHMARK // AWS EC2
        </span>
        <span className="font-mono-tech text-[10px] text-[var(--ink-secondary)]">
          144 K6 RUNS
        </span>
      </div>

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-white">{r.label}</span>
              <span className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">{r.note}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div className={`h-full rounded-full ${r.tone}`} style={{ width: `${r.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[var(--border-subtle)] pt-3">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] p-2.5">
          <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-[var(--signal-amber)]">
            <Cpu className="h-3 w-3" /> TIPPING POINT
          </div>
          <div className="mt-1 text-xs font-bold text-white">100 KB Payload</div>
          <div className="text-[11px] text-[var(--ink-secondary)]">HTTP/2 TCP HoL blocking threshold</div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] p-2.5">
          <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">OBSERVABILITY</div>
          <div className="mt-1 text-xs font-bold text-white">Prometheus + Grafana</div>
          <div className="text-[11px] text-[var(--ink-secondary)]">50–200 VUs · 1 KB to 1 MB matrix</div>
        </div>
      </div>
    </div>
  );
}

function QrisPipelineDiagram() {
  const steps = [
    { tag: "TAG 01", title: "Static QRIS Input", detail: "POI=11 · Merchant ID" },
    { tag: "TAG 54", title: "Inject Amount & POI=12", detail: "Dynamic TLV builder" },
    { tag: "TAG 63", title: "CRC16-CCITT Checksum", detail: "Poly 0x1021 · Init 0xFFFF" },
  ];

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[#0b0e15] p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-bright)]">
          STATELESS TLV PIPELINE // EMVCo
        </span>
        <span className="font-mono-tech text-[10px] text-[var(--signal-emerald)]">
          GENERATE-ONLY
        </span>
      </div>

      <div className="space-y-2">
        {steps.map((s, idx) => (
          <div
            key={s.tag}
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-2.5"
          >
            <div className="flex items-center gap-2.5">
              <span className="font-mono-tech rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-bright)]">
                {s.tag}
              </span>
              <div>
                <div className="text-xs font-bold text-white">{s.title}</div>
                <div className="font-mono-tech text-[10px] text-[var(--ink-secondary)]">{s.detail}</div>
              </div>
            </div>
            {idx < steps.length - 1 ? (
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--signal-emerald)]" />
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-white/[0.02] px-3 py-2 text-[11px]">
        <span className="font-mono-tech text-[var(--ink-secondary)]">OUTPUT // PNG Stream + Vue 3 UI</span>
        <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] text-[var(--signal-emerald)]">
          <CheckCircle2 className="h-3 w-3" /> OpenAPI 3.0
        </span>
      </div>
    </div>
  );
}

function ProjectDiagram({ id }: { id: Project["id"] }) {
  if (id === "londri-pos") return <LondriTopologyDiagram />;
  if (id === "rest-vs-grpc") return <GrpcBenchmarkDiagram />;
  return <QrisPipelineDiagram />;
}

export function Projects() {
  return (
    <section
      id="work"
      className="section-rule relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32"
    >
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <Reveal>
          <span className="eyebrow">03 // SHIPPED SYSTEMS</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-5xl">
            Selected engineering work.
          </h2>
        </Reveal>

        <Reveal delay={0.08}>
          <p className="max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
            Three production-verified systems spanning multi-role accrual POS, IEEE Xplore
            microservice telemetry, and EMVCo payment protocol engineering.
          </p>
        </Reveal>
      </div>

      <div className="mt-12 space-y-8">
        {projects.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.06}>
            <SpotlightCard className="panel-elevated overflow-hidden rounded-2xl">
              <div className="grid gap-8 p-6 md:grid-cols-12 md:p-8 lg:gap-10">
                {/* Left Narrative & Links */}
                <div className="flex flex-col justify-between md:col-span-6">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-bright)]">
                        {String(i + 1).padStart(2, "0")} // {p.year}
                      </span>
                      <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                    </div>

                    <h3 className="mt-3 text-2xl font-bold tracking-tight text-white md:text-3xl">
                      {p.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[var(--accent-bright)]">
                      {p.subtitle}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {p.description}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {p.tech.map((t) => (
                        <span
                          key={t}
                          className="font-mono-tech rounded-md border border-[var(--border-subtle)] bg-white/[0.03] px-2.5 py-1 text-[11px] text-[var(--ink-primary)]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <a
                      href={p.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#0a0c10] transition-colors hover:bg-[var(--accent-bright)] hover:text-white active:translate-y-px"
                    >
                      <Github className="h-3.5 w-3.5" />
                      <span>Repository</span>
                    </a>
                    {p.demo && (
                      <a
                        href={p.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--surface-1)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] active:translate-y-px"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
                        <span>{p.demoLabel ?? "Live Demo"}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Right Authentic Architecture / Benchmark Diagram + KPI Strip */}
                <div className="flex flex-col justify-between gap-4 md:col-span-6">
                  <ProjectDiagram id={p.id} />

                  <div className="grid grid-cols-3 gap-2.5">
                    {p.metrics.map((m) => (
                      <div
                        key={m.label}
                        className="panel rounded-xl px-3 py-3 text-center"
                      >
                        <div className="font-mono-tech text-sm font-bold text-white md:text-base">
                          {m.value}
                        </div>
                        <div className="mt-0.5 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                          {m.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
