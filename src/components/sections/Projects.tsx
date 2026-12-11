"use client";

import { ExternalLink, ArrowRight } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { projects, type Project } from "@/lib/data";
import { Reveal } from "@/components/ui/Reveal";

function LondriSchematic() {
  return (
    <div className="panel rounded-xl p-5">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <span className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
          System Topology
        </span>
        <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">3-App Suite</span>
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3">
          <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">Web Admin</div>
          <div className="mt-1 text-xs font-semibold text-white">Next.js Superadmin</div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
            Cash vs. accrual net settlement, 31-day closing charts
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3">
          <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">Android Staff</div>
          <div className="mt-1 text-xs font-semibold text-white">Ionic Vue + Capacitor</div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
            Mobile cashier POS and order intake workflow
          </div>
        </div>
      </div>

      <div className="my-2.5 flex items-center gap-2 text-[var(--ink-muted)]">
        <span className="h-px flex-1 bg-[var(--border-subtle)]" />
        <span className="font-mono-tech text-[10px]">HTTPS &middot; JWT/RBAC &middot; OpenAPI</span>
        <span className="h-px flex-1 bg-[var(--border-subtle)]" />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface-2)] p-3">
          <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">Core API</div>
          <div className="mt-1 text-xs font-semibold text-white">Express 5 + Prisma</div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
            Deposit isolation, ledger reconciliation &amp; audit
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3">
          <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">Storage</div>
          <div className="mt-1 text-xs font-semibold text-white">Neon PostgreSQL</div>
          <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
            ACID transactions and indexed daily rollups
          </div>
        </div>
      </div>
    </div>
  );
}

function GrpcBenchmarkSchematic() {
  const rows = [
    { label: "gRPC (HTTP/2 + Protobuf)", pct: 100, note: "+45.9% peak RPS", fill: "bg-white" },
    { label: "REST API (HTTP/1.1 + JSON)", pct: 68, note: "Baseline (1 MB / 100 VU)", fill: "bg-zinc-500" },
  ];

  return (
    <div className="panel rounded-xl p-5">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <span className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
          AWS EC2 Load Matrix
        </span>
        <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">144 K6 Runs</span>
      </div>

      <div className="mt-4 space-y-3.5">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-white">{r.label}</span>
              <span className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">{r.note}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div className={`h-full rounded-full ${r.fill}`} style={{ width: `${r.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      <dl className="mt-5 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] text-xs">
        <div className="flex items-center justify-between py-2">
          <dt className="text-[var(--ink-muted)]">HTTP/2 HoL Tipping Point</dt>
          <dd className="font-mono-tech text-white">100 KB Payload</dd>
        </div>
        <div className="flex items-center justify-between py-2">
          <dt className="text-[var(--ink-muted)]">Telemetry Stack</dt>
          <dd className="font-mono-tech text-[var(--ink-secondary)]">Prometheus + Grafana</dd>
        </div>
      </dl>
    </div>
  );
}

function QrisPipelineSchematic() {
  const steps = [
    { tag: "TAG 01", title: "Static QRIS Parse", detail: "POI 11 · Merchant Payload" },
    { tag: "TAG 54", title: "Inject Amount & POI 12", detail: "Dynamic TLV Builder" },
    { tag: "TAG 63", title: "CRC16-CCITT Checksum", detail: "Poly 0x1021 · Init 0xFFFF" },
  ];

  return (
    <div className="panel rounded-xl p-5">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <span className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
          Stateless EMVCo Pipeline
        </span>
        <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">Generate-Only</span>
      </div>

      <div className="mt-4 divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
        {steps.map((s) => (
          <div key={s.tag} className="flex items-center justify-between gap-3 py-2.5">
            <div className="flex items-center gap-3">
              <span className="font-mono-tech w-14 shrink-0 text-[11px] text-[var(--ink-muted)]">
                {s.tag}
              </span>
              <div>
                <div className="text-xs font-medium text-white">{s.title}</div>
                <div className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                  {s.detail}
                </div>
              </div>
            </div>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between font-mono-tech text-[11px] text-[var(--ink-secondary)]">
        <span>Output: PNG Stream + Vue 3 UI</span>
        <span>OpenAPI 3.0</span>
      </div>
    </div>
  );
}

function ProjectSchematic({ id }: { id: Project["id"] }) {
  if (id === "londri-pos") return <LondriSchematic />;
  if (id === "rest-vs-grpc") return <GrpcBenchmarkSchematic />;
  return <QrisPipelineSchematic />;
}

export function Projects() {
  return (
    <section
      id="work"
      className="section-rule relative mx-auto max-w-5xl px-5 py-20 md:px-10 md:py-28"
    >
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <Reveal>
          <span className="eyebrow">Selected Work</span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white md:text-4xl">
            Three shipped engineering systems.
          </h2>
        </Reveal>

        <Reveal delay={0.06}>
          <p className="max-w-sm text-xs leading-relaxed text-[var(--ink-secondary)] md:text-sm">
            Production multi-app POS, IEEE Xplore microservice telemetry, and EMVCo payment gateway
            engineering.
          </p>
        </Reveal>
      </div>

      <div className="mt-12 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
        {projects.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.05}>
            <article className="grid gap-8 py-12 lg:grid-cols-12 lg:gap-10">
              <div className="flex flex-col justify-between lg:col-span-6">
                <div>
                  <div className="font-mono-tech text-xs text-[var(--ink-muted)]">
                    {String(i + 1).padStart(2, "0")} &middot; {p.year}
                  </div>
                  <h3 className="mt-2 text-xl font-semibold tracking-tight text-white md:text-2xl">
                    {p.title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">{p.subtitle}</p>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {p.description}
                  </p>

                  <div className="mt-5 font-mono-tech text-xs text-[var(--ink-muted)]">
                    {p.tech.join(" · ")}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={p.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0b0c0e] transition-colors hover:bg-zinc-200"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>Repository</span>
                  </a>
                  {p.demo && (
                    <a
                      href={p.demo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                      <span>{p.demoLabel ?? "Live Demo"}</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 lg:col-span-6">
                <ProjectSchematic id={p.id} />

                <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)]">
                  {p.metrics.map((m) => (
                    <div key={m.label} className="px-3 py-3 text-center">
                      <div className="font-mono-tech text-xs font-semibold text-white md:text-sm">
                        {m.value}
                      </div>
                      <div className="mt-0.5 text-[10px] text-[var(--ink-muted)]">{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
