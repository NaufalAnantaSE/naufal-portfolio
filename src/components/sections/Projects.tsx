"use client";

import { ArrowUpRight } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { projects } from "@/lib/data";
import { Reveal } from "@/components/ui/Reveal";

/* Crisp Vector Monochrome Architectural Blueprint for Londri 3-App Ecosystem */
function LondriTopologyDiagram() {
  return (
    <figure className="glass-plate relative overflow-hidden p-5 md:p-7">
      <div className="mb-4 flex items-center justify-between font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <span>FIG 01 &middot; SYSTEM ARCHITECTURE</span>
        <span className="text-[var(--ink-primary)]">3-APP ECOSYSTEM</span>
      </div>

      <svg
        viewBox="0 0 640 270"
        className="h-auto w-full"
        role="img"
        aria-label="Londri 3-application system architecture connecting Next.js Admin and Ionic Android Staff clients through Express 5 Prisma API to Neon PostgreSQL"
      >
        <defs>
          <pattern id="londri-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(255,255,255,0.035)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="640" height="270" fill="url(#londri-grid)" />

        {/* 45-degree chamfered architecture traces */}
        <path
          d="M 196 68 L 228 68 L 254 126 L 286 126"
          fill="none"
          stroke="rgba(168,85,247,0.48)"
          strokeWidth="1.25"
        />
        <path
          d="M 196 202 L 228 202 L 254 144 L 286 144"
          fill="none"
          stroke="rgba(168,85,247,0.48)"
          strokeWidth="1.25"
        />
        <line
          x1="448"
          y1="135"
          x2="490"
          y2="135"
          stroke="#ea580c"
          strokeWidth="1.7"
        />

        {/* Via pads */}
        <circle cx="228" cy="68" r="2.5" fill="#050506" stroke="#a855f7" strokeWidth="1.1" />
        <circle cx="228" cy="202" r="2.5" fill="#050506" stroke="#a855f7" strokeWidth="1.1" />
        <circle cx="286" cy="126" r="3" fill="#facc15" />
        <circle cx="286" cy="144" r="3" fill="#facc15" />
        <circle cx="490" cy="135" r="3.5" fill="#facc15" />

        {/* Left Top: Next.js Admin */}
        <rect
          x="16"
          y="26"
          width="180"
          height="84"
          fill="rgba(11,11,14,0.94)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1"
        />
        <line x1="16" y1="26.5" x2="196" y2="26.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
        <text x="30" y="50" fill="#71717a" fontSize="10" fontFamily="monospace">
          CLIENT 01 &middot; WEB
        </text>
        <text x="30" y="71" fill="#f5f5f7" fontSize="13" fontWeight="600" fontFamily="sans-serif">
          Next.js Superadmin
        </text>
        <text x="30" y="92" fill="#a1a1aa" fontSize="10" fontFamily="monospace">
          Cash vs Accrual &middot; 31d
        </text>

        {/* Left Bottom: Ionic Staff APK */}
        <rect
          x="16"
          y="160"
          width="180"
          height="84"
          fill="rgba(11,11,14,0.94)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1"
        />
        <line x1="16" y1="160.5" x2="196" y2="160.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
        <text x="30" y="184" fill="#71717a" fontSize="10" fontFamily="monospace">
          CLIENT 02 &middot; ANDROID
        </text>
        <text x="30" y="205" fill="#f5f5f7" fontSize="13" fontWeight="600" fontFamily="sans-serif">
          Ionic Vue Capacitor
        </text>
        <text x="30" y="226" fill="#a1a1aa" fontSize="10" fontFamily="monospace">
          POS Intake &middot; QRIS
        </text>

        {/* Center Focal Core: Express 5 API (Dark burnt orange focal frame + gold corners) */}
        <rect
          x="286"
          y="78"
          width="162"
          height="114"
          fill="rgba(17,17,21,0.96)"
          stroke="#ea580c"
          strokeWidth="1.4"
        />
        <rect x="284" y="76" width="4" height="4" fill="#facc15" />
        <rect x="446" y="190" width="4" height="4" fill="#facc15" />
        <text x="300" y="102" fill="#facc15" fontSize="10" fontFamily="monospace">
          CORE API
        </text>
        <text x="300" y="124" fill="#f5f5f7" fontSize="14" fontWeight="600" fontFamily="sans-serif">
          Express 5 + Prisma
        </text>
        <text x="300" y="146" fill="#a1a1aa" fontSize="10" fontFamily="monospace">
          JWT / RBAC / OpenAPI
        </text>
        <text x="300" y="166" fill="#a1a1aa" fontSize="10" fontFamily="monospace">
          Deposit Isolation
        </text>

        {/* Right: Neon PostgreSQL */}
        <rect
          x="490"
          y="88"
          width="134"
          height="94"
          fill="rgba(11,11,14,0.94)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />
        <line x1="490" y1="88.5" x2="624" y2="88.5" stroke="rgba(250,204,21,0.45)" strokeWidth="1" />
        <text x="504" y="112" fill="#71717a" fontSize="10" fontFamily="monospace">
          LEDGER DB
        </text>
        <text x="504" y="134" fill="#f5f5f7" fontSize="13" fontWeight="600" fontFamily="sans-serif">
          Neon Postgres
        </text>
        <text x="504" y="156" fill="#a1a1aa" fontSize="10" fontFamily="monospace">
          ACID Daily Close
        </text>
      </svg>
    </figure>
  );
}

/* Publication-Grade Monochrome Glass Chart for IEEE Xplore gRPC vs REST Study */
function GrpcTufteChart() {
  return (
    <figure className="mt-6 border-t border-[var(--border-subtle)] pt-5">
      <div className="mb-3 flex items-center justify-between font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <span>FIG 02 &middot; RELATIVE THROUGHPUT (100 VU)</span>
        <span className="text-[var(--ink-primary)]">+45.9% PEAK gRPC</span>
      </div>

      <svg
        viewBox="0 0 460 156"
        className="h-auto w-full"
        role="img"
        aria-label="Relative throughput comparison between gRPC HTTP/2 Protobuf and REST HTTP/1.1 JSON across 1 KB to 1 MB payloads showing the 100 KB Head-of-Line blocking threshold"
      >
        <defs>
          <linearGradient id="grpc-glass-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(234,88,12,0.28)" />
            <stop offset="100%" stopColor="rgba(194,65,12,0)" />
          </linearGradient>
        </defs>

        {/* Horizontal axis & reference lines */}
        <line x1="28" y1="126" x2="444" y2="126" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <line x1="28" y1="76" x2="444" y2="76" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        <line x1="28" y1="26" x2="444" y2="26" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />

        {/* Warm burnt-orange area fill under gRPC curve */}
        <path
          d="M 28 84 C 110 66, 196 52, 282 60 C 348 54, 398 38, 444 30 L 444 126 L 28 126 Z"
          fill="url(#grpc-glass-fill)"
        />

        {/* 100 KB HoL Tipping Point vertical marker */}
        <line
          x1="282"
          y1="16"
          x2="282"
          y2="126"
          stroke="rgba(234,88,12,0.72)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <text x="212" y="25" fill="#facc15" fontSize="9.5" fontFamily="monospace">
          100 KB HoL
        </text>

        {/* REST baseline curve (royal lilac-purple) */}
        <path
          d="M 28 96 C 110 88, 196 84, 282 90 C 348 94, 398 104, 444 108"
          fill="none"
          stroke="#a855f7"
          strokeWidth="1.6"
        />

        {/* gRPC primary curve (forged yellow-gold) */}
        <path
          d="M 28 84 C 110 66, 196 52, 282 60 C 348 54, 398 38, 444 30"
          fill="none"
          stroke="#facc15"
          strokeWidth="2.3"
        />

        {/* Data markers */}
        <circle cx="282" cy="60" r="3.2" fill="#ea580c" stroke="#facc15" strokeWidth="1" />
        <circle cx="444" cy="30" r="3.5" fill="#facc15" />
        <circle cx="444" cy="108" r="3" fill="#a855f7" />

        {/* Inline curve labels */}
        <text x="360" y="20" fill="#facc15" fontSize="10" fontWeight="600" fontFamily="monospace">
          gRPC (HTTP/2)
        </text>
        <text x="352" y="120" fill="#c084fc" fontSize="9.5" fontFamily="monospace">
          REST (HTTP/1.1)
        </text>

        {/* X-Axis payload ticks */}
        <text x="28" y="144" fill="#71717a" fontSize="9.5" fontFamily="monospace">1 KB</text>
        <text x="148" y="144" fill="#71717a" fontSize="9.5" fontFamily="monospace">10 KB</text>
        <text x="264" y="144" fill="#facc15" fontSize="9.5" fontFamily="monospace">100 KB</text>
        <text x="418" y="144" fill="#71717a" fontSize="9.5" fontFamily="monospace">1 MB</text>
      </svg>
    </figure>
  );
}

/* Authentic EMVCo TLV Wire-Format Spec Block for Dynamic QRIS Gateway */
function QrisWireSpec() {
  const frames = [
    { tag: "01", len: "02", val: "11 -> 12", desc: "Point of Initiation (Dynamic)" },
    { tag: "54", len: "06", val: "150000", desc: "Injected Transaction Amount" },
    { tag: "63", len: "04", val: "A7C2", desc: "CRC16-CCITT (Poly 0x1021)" },
  ];

  return (
    <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
      <div className="mb-3 flex items-center justify-between font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <span>EMVCO TLV MUTATION</span>
        <span>STATELESS</span>
      </div>
      <div className="space-y-2 font-mono-tech text-xs">
        {frames.map((f) => (
          <div
            key={f.tag}
            className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 last:border-b-0 last:pb-0"
          >
            <div className="flex items-baseline gap-2">
              <span className="text-[var(--ink-muted)]">T{f.tag}</span>
              <span className="text-[var(--ink-muted)]">L{f.len}</span>
              <span className="font-medium text-[var(--accent-bright)]">{f.val}</span>
            </div>
            <span className="text-[11px] text-[var(--ink-secondary)]">{f.desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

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
            Selected Work
          </h2>
          <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
            03 Shipped Systems &middot; 2026
          </span>
        </div>
      </Reveal>

      {/* FEATURED FLAGSHIP 01: Full-Width Asymmetric Case Study */}
      <Reveal delay={0.05}>
        <article className="grid items-center gap-10 border-b border-[var(--border-subtle)] py-14 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <div className="font-mono-tech text-xs text-[var(--accent-bright)]">
              01 &middot; PRODUCTION SUITE &middot; {londri.year}
            </div>
            <h3 className="font-display mt-3 text-2xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-3xl">
              {londri.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {londri.description}
            </p>

            {/* Unboxed Typographic Spec Row */}
            <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-[var(--border-subtle)] py-4">
              {londri.metrics.map((m) => (
                <div key={m.label}>
                  <dd className="font-display text-sm font-semibold text-[var(--ink-primary)] md:text-base">
                    {m.value}
                  </dd>
                  <dt className="mt-0.5 font-mono-tech text-[10px] text-[var(--ink-muted)]">
                    {m.label}
                  </dt>
                </div>
              ))}
            </dl>

            <div className="mt-5 font-mono-tech text-[11px] text-[var(--ink-muted)]">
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
                  <span>{londri.demoLabel ?? "Live Demo"}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <a
                href={londri.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary px-4 py-2 text-xs"
              >
                <Github className="h-3.5 w-3.5" />
                <span>Repository</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <LondriTopologyDiagram />
          </div>
        </article>
      </Reveal>

      {/* PAIRED SYSTEMS 02 & 03: Asymmetric 7 / 5 Editorial Split */}
      <div className="grid gap-12 pt-14 lg:grid-cols-12 lg:gap-12">
        {/* 02: REST vs gRPC IEEE Xplore Benchmark */}
        <Reveal delay={0.08} className="lg:col-span-7">
          <article className="glass-plate flex h-full flex-col justify-between p-6 md:p-8">
            <div>
              <div className="flex items-center justify-between font-mono-tech text-xs">
                <span className="text-[var(--accent-bright)]">02 &middot; IEEE XPLORE #11804203</span>
                <span className="text-[var(--ink-muted)]">{benchmark.year}</span>
              </div>
              <h3 className="font-display mt-3 text-xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-2xl">
                {benchmark.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {benchmark.description}
              </p>

              <GrpcTufteChart />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
              <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                NestJS / gRPC / Protobuf / AWS EC2 / K6
              </span>
              <div className="flex items-center gap-4 text-xs font-medium">
                {benchmark.demo && (
                  <a
                    href={benchmark.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 whitespace-nowrap text-[var(--accent-bright)] transition-colors hover:text-[var(--ink-primary)]"
                  >
                    <span>IEEE Paper</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                <a
                  href={benchmark.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span>Source</span>
                </a>
              </div>
            </div>
          </article>
        </Reveal>

        {/* 03: Dynamic QRIS EMVCo Gateway */}
        <Reveal delay={0.12} className="lg:col-span-5">
          <article className="flex h-full flex-col justify-between border border-[var(--border-subtle)] bg-[var(--paper)] p-6 md:p-8">
            <div>
              <div className="flex items-center justify-between font-mono-tech text-xs">
                <span className="text-[var(--ink-secondary)]">03 &middot; PAYMENT PROTOCOL</span>
                <span className="text-[var(--ink-muted)]">{qris.year}</span>
              </div>
              <h3 className="font-display mt-3 text-xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-2xl">
                {qris.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {qris.description}
              </p>

              <QrisWireSpec />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
              <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                Express / Vue 3 / OpenAPI 3.0
              </span>
              <a
                href={qris.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-bright)]"
              >
                <Github className="h-3.5 w-3.5" />
                <span>Repository</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}
