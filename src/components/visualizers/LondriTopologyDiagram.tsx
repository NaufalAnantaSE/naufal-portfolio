"use client";

import { useState } from "react";
import { projectsCopy } from "@/lib/copy";

type NodeId = "web" | "android" | "api" | "db" | "qris";

type TopologyNode = {
  id: NodeId;
  code: string;
  shortLabel: string;
  tag: string;
  title: string;
  meta: string;
  protocol: string;
  contract: string;
  scope: string;
};

const { diagram } = projectsCopy.featured;

const TOPOLOGY_NODES: readonly TopologyNode[] = [
  {
    id: "web",
    code: "01",
    shortLabel: "Admin Next.js",
    tag: diagram.nodes.webClient.tag,
    title: diagram.nodes.webClient.title,
    meta: diagram.nodes.webClient.meta,
    protocol: "HTTPS / REST",
    contract: "JWT + RBAC",
    scope: "Cash vs Accrual · 31-Day Daily Close",
  },
  {
    id: "android",
    code: "02",
    shortLabel: "Staff APK",
    tag: diagram.nodes.androidClient.tag,
    title: diagram.nodes.androidClient.title,
    meta: diagram.nodes.androidClient.meta,
    protocol: "HTTPS / REST",
    contract: "Capacitor Android",
    scope: "Counter POS Intake & QRIS Checkout",
  },
  {
    id: "api",
    code: "03",
    shortLabel: "Express 5 API",
    tag: diagram.nodes.coreApi.tag,
    title: diagram.nodes.coreApi.title,
    meta: `${diagram.nodes.coreApi.metaPrimary} · ${diagram.nodes.coreApi.metaSecondary}`,
    protocol: "Express 5 / Prisma",
    contract: "OpenAPI 3.0 · JWT",
    scope: "Deposit Isolation & Settlement Engine",
  },
  {
    id: "db",
    code: "04",
    shortLabel: "Neon Postgres",
    tag: diagram.nodes.ledgerDb.tag,
    title: diagram.nodes.ledgerDb.title,
    meta: diagram.nodes.ledgerDb.meta,
    protocol: "TLS / SQL Pool",
    contract: "Prisma Schema",
    scope: "ACID Daily Closing & Net Settlement",
  },
  {
    id: "qris",
    code: "05",
    shortLabel: "Static QRIS",
    tag: "PAYMENT · EMVCO",
    title: "Static QRIS Gen",
    meta: "Generate-Only TLV",
    protocol: "EMVCo TLV Wire",
    contract: "CRC16-CCITT 0x1021",
    scope: "Stateless Checkout Payload Builder",
  },
];

type TraceId = "web-api" | "android-api" | "api-db" | "api-qris";

type TraceStyle = {
  stroke: string;
  width: number;
  padFill: string;
};

function getTraceStyle(activeNode: NodeId, trace: TraceId): TraceStyle {
  const muted: TraceStyle = {
    stroke: "rgba(255, 255, 255, 0.14)",
    width: 1.15,
    padFill: "#050506",
  };

  if (activeNode === "web") {
    if (trace === "web-api") return { stroke: "#facc15", width: 1.9, padFill: "#facc15" };
    if (trace === "api-db") return { stroke: "#ea580c", width: 1.7, padFill: "#ea580c" };
    return muted;
  }

  if (activeNode === "android") {
    if (trace === "android-api") return { stroke: "#facc15", width: 1.9, padFill: "#facc15" };
    if (trace === "api-qris") return { stroke: "#ea580c", width: 1.7, padFill: "#ea580c" };
    if (trace === "api-db") return { stroke: "#a855f7", width: 1.5, padFill: "#a855f7" };
    return muted;
  }

  if (activeNode === "api") {
    if (trace === "web-api" || trace === "android-api") {
      return { stroke: "#a855f7", width: 1.55, padFill: "#a855f7" };
    }
    if (trace === "api-db") return { stroke: "#ea580c", width: 1.85, padFill: "#ea580c" };
    if (trace === "api-qris") return { stroke: "#facc15", width: 1.85, padFill: "#facc15" };
  }

  if (activeNode === "db") {
    if (trace === "api-db") return { stroke: "#facc15", width: 1.9, padFill: "#facc15" };
    if (trace === "web-api") return { stroke: "#ea580c", width: 1.6, padFill: "#ea580c" };
    if (trace === "android-api") return { stroke: "#a855f7", width: 1.45, padFill: "#a855f7" };
    return muted;
  }

  // activeNode === "qris"
  if (trace === "api-qris") return { stroke: "#facc15", width: 1.9, padFill: "#facc15" };
  if (trace === "android-api") return { stroke: "#ea580c", width: 1.65, padFill: "#ea580c" };
  return muted;
}

export function LondriTopologyDiagram() {
  const [selectedId, setSelectedId] = useState<NodeId>("api");
  const [hoveredId, setHoveredId] = useState<NodeId | null>(null);

  const activeId = hoveredId ?? selectedId;
  const activeNode = TOPOLOGY_NODES.find((n) => n.id === activeId) ?? TOPOLOGY_NODES[2];

  const tWebApi = getTraceStyle(activeId, "web-api");
  const tAndroidApi = getTraceStyle(activeId, "android-api");
  const tApiDb = getTraceStyle(activeId, "api-db");
  const tApiQris = getTraceStyle(activeId, "api-qris");

  const isActive = (id: NodeId) => activeId === id;

  return (
    <figure className="glass-plate relative overflow-hidden p-5 md:p-7">
      <div className="mb-4 flex items-center justify-between gap-2 font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <span>{diagram.figureIndex}</span>
        <span className="text-[var(--ink-primary)]">{diagram.figureTag}</span>
      </div>

      <svg
        viewBox="0 0 640 292"
        className="h-auto w-full select-none"
        role="img"
        aria-label={diagram.ariaLabel}
        onMouseLeave={() => setHoveredId(null)}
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
        <rect width="640" height="292" fill="url(#londri-grid)" />

        {/* 45-degree chamfered architecture traces */}
        <path
          d="M 194 64 L 214 64 L 236 128 L 252 128"
          fill="none"
          stroke={tWebApi.stroke}
          strokeWidth={tWebApi.width}
          className="transition-[stroke,stroke-width] duration-150"
        />
        <path
          d="M 194 228 L 214 228 L 236 164 L 252 164"
          fill="none"
          stroke={tAndroidApi.stroke}
          strokeWidth={tAndroidApi.width}
          className="transition-[stroke,stroke-width] duration-150"
        />
        <path
          d="M 412 128 L 428 128 L 450 70 L 464 70"
          fill="none"
          stroke={tApiDb.stroke}
          strokeWidth={tApiDb.width}
          className="transition-[stroke,stroke-width] duration-150"
        />
        <path
          d="M 412 164 L 428 164 L 450 222 L 464 222"
          fill="none"
          stroke={tApiQris.stroke}
          strokeWidth={tApiQris.width}
          className="transition-[stroke,stroke-width] duration-150"
        />

        {/* Via pads */}
        <circle cx="214" cy="64" r="2.5" fill={tWebApi.padFill} stroke={tWebApi.stroke} strokeWidth="1.1" />
        <circle cx="252" cy="128" r="3" fill={tWebApi.stroke} />
        <circle cx="214" cy="228" r="2.5" fill={tAndroidApi.padFill} stroke={tAndroidApi.stroke} strokeWidth="1.1" />
        <circle cx="252" cy="164" r="3" fill={tAndroidApi.stroke} />
        <circle cx="428" cy="128" r="2.5" fill={tApiDb.padFill} stroke={tApiDb.stroke} strokeWidth="1.1" />
        <circle cx="464" cy="70" r="3.2" fill={tApiDb.stroke} />
        <circle cx="428" cy="164" r="2.5" fill={tApiQris.padFill} stroke={tApiQris.stroke} strokeWidth="1.1" />
        <circle cx="464" cy="222" r="3.2" fill={tApiQris.stroke} />

        {/* Node 01 — Left Top: Next.js Superadmin */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredId("web")}
          onClick={() => setSelectedId("web")}
        >
          <rect
            x="16"
            y="22"
            width="178"
            height="84"
            fill={isActive("web") ? "rgba(35,15,7,0.88)" : "rgba(11,11,14,0.94)"}
            stroke={isActive("web") ? "#facc15" : "rgba(255,255,255,0.18)"}
            strokeWidth={isActive("web") ? "1.4" : "1"}
          />
          <line
            x1="16"
            y1="22.5"
            x2="194"
            y2="22.5"
            stroke={isActive("web") ? "#facc15" : "rgba(255,255,255,0.28)"}
            strokeWidth="1"
          />
          {isActive("web") && (
            <>
              <rect x="14" y="20" width="4" height="4" fill="#facc15" />
              <rect x="192" y="104" width="4" height="4" fill="#facc15" />
            </>
          )}
          <text
            x="28"
            y="45"
            fill={isActive("web") ? "#facc15" : "#82828c"}
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.webClient.tag}
          </text>
          <text
            x="28"
            y="67"
            fill="#f5f5f7"
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-space-grotesk), system-ui, sans-serif"
          >
            {diagram.nodes.webClient.title}
          </text>
          <text
            x="28"
            y="88"
            fill="#a1a1aa"
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.webClient.meta}
          </text>
        </g>

        {/* Node 02 — Left Bottom: Ionic Staff APK */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredId("android")}
          onClick={() => setSelectedId("android")}
        >
          <rect
            x="16"
            y="186"
            width="178"
            height="84"
            fill={isActive("android") ? "rgba(35,15,7,0.88)" : "rgba(11,11,14,0.94)"}
            stroke={isActive("android") ? "#facc15" : "rgba(255,255,255,0.18)"}
            strokeWidth={isActive("android") ? "1.4" : "1"}
          />
          <line
            x1="16"
            y1="186.5"
            x2="194"
            y2="186.5"
            stroke={isActive("android") ? "#facc15" : "rgba(255,255,255,0.28)"}
            strokeWidth="1"
          />
          {isActive("android") && (
            <>
              <rect x="14" y="184" width="4" height="4" fill="#facc15" />
              <rect x="192" y="268" width="4" height="4" fill="#facc15" />
            </>
          )}
          <text
            x="28"
            y="209"
            fill={isActive("android") ? "#facc15" : "#82828c"}
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.androidClient.tag}
          </text>
          <text
            x="28"
            y="231"
            fill="#f5f5f7"
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-space-grotesk), system-ui, sans-serif"
          >
            {diagram.nodes.androidClient.title}
          </text>
          <text
            x="28"
            y="252"
            fill="#a1a1aa"
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.androidClient.meta}
          </text>
        </g>

        {/* Node 03 — Center Focal Core: Express 5 API */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredId("api")}
          onClick={() => setSelectedId("api")}
        >
          <rect
            x="252"
            y="88"
            width="160"
            height="116"
            fill={isActive("api") ? "rgba(35,15,7,0.92)" : "rgba(17,17,21,0.96)"}
            stroke={isActive("api") ? "#facc15" : "#ea580c"}
            strokeWidth={isActive("api") ? "1.6" : "1.25"}
          />
          <rect x="250" y="86" width="4" height="4" fill="#facc15" />
          <rect x="410" y="202" width="4" height="4" fill="#facc15" />
          <text
            x="266"
            y="112"
            fill="#facc15"
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.coreApi.tag}
          </text>
          <text
            x="266"
            y="135"
            fill="#f5f5f7"
            fontSize="13.5"
            fontWeight="600"
            fontFamily="var(--font-space-grotesk), system-ui, sans-serif"
          >
            {diagram.nodes.coreApi.title}
          </text>
          <text
            x="266"
            y="158"
            fill="#a1a1aa"
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.coreApi.metaPrimary}
          </text>
          <text
            x="266"
            y="178"
            fill="#a1a1aa"
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.coreApi.metaSecondary}
          </text>
        </g>

        {/* Node 04 — Right Top: Neon PostgreSQL */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredId("db")}
          onClick={() => setSelectedId("db")}
        >
          <rect
            x="464"
            y="22"
            width="160"
            height="96"
            fill={isActive("db") ? "rgba(35,15,7,0.88)" : "rgba(11,11,14,0.94)"}
            stroke={isActive("db") ? "#facc15" : "rgba(255,255,255,0.22)"}
            strokeWidth={isActive("db") ? "1.4" : "1"}
          />
          <line
            x1="464"
            y1="22.5"
            x2="624"
            y2="22.5"
            stroke={isActive("db") ? "#facc15" : "rgba(250,204,21,0.45)"}
            strokeWidth="1"
          />
          {isActive("db") && (
            <>
              <rect x="462" y="20" width="4" height="4" fill="#facc15" />
              <rect x="622" y="116" width="4" height="4" fill="#facc15" />
            </>
          )}
          <text
            x="478"
            y="47"
            fill={isActive("db") ? "#facc15" : "#82828c"}
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.ledgerDb.tag}
          </text>
          <text
            x="478"
            y="71"
            fill="#f5f5f7"
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-space-grotesk), system-ui, sans-serif"
          >
            {diagram.nodes.ledgerDb.title}
          </text>
          <text
            x="478"
            y="95"
            fill="#a1a1aa"
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            {diagram.nodes.ledgerDb.meta}
          </text>
        </g>

        {/* Node 05 — Right Bottom: Static QRIS Generator */}
        <g
          className="cursor-pointer"
          onMouseEnter={() => setHoveredId("qris")}
          onClick={() => setSelectedId("qris")}
        >
          <rect
            x="464"
            y="174"
            width="160"
            height="96"
            fill={isActive("qris") ? "rgba(35,15,7,0.88)" : "rgba(11,11,14,0.94)"}
            stroke={isActive("qris") ? "#facc15" : "rgba(255,255,255,0.22)"}
            strokeWidth={isActive("qris") ? "1.4" : "1"}
          />
          <line
            x1="464"
            y1="174.5"
            x2="624"
            y2="174.5"
            stroke={isActive("qris") ? "#facc15" : "rgba(168,85,247,0.5)"}
            strokeWidth="1"
          />
          {isActive("qris") && (
            <>
              <rect x="462" y="172" width="4" height="4" fill="#facc15" />
              <rect x="622" y="268" width="4" height="4" fill="#facc15" />
            </>
          )}
          <text
            x="478"
            y="199"
            fill={isActive("qris") ? "#facc15" : "#82828c"}
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            PAYMENT &middot; EMVCO
          </text>
          <text
            x="478"
            y="223"
            fill="#f5f5f7"
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-space-grotesk), system-ui, sans-serif"
          >
            Static QRIS Gen
          </text>
          <text
            x="478"
            y="247"
            fill="#a1a1aa"
            fontSize="9.5"
            fontFamily="var(--font-plex-mono), ui-monospace, monospace"
          >
            Generate-Only TLV
          </text>
        </g>
      </svg>

      {/* Keyboard-Accessible Topology Node Selector */}
      <div
        role="group"
        aria-label="Inspect Londri architecture node"
        className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3.5"
      >
        {TOPOLOGY_NODES.map((node) => {
          const active = activeId === node.id;
          return (
            <button
              key={node.id}
              type="button"
              aria-pressed={selectedId === node.id}
              onClick={() => setSelectedId(node.id)}
              onMouseEnter={() => setHoveredId(node.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setSelectedId(node.id)}
              className={`rounded-[4px] border px-2 py-1 font-mono-tech text-[10.5px] transition-colors duration-150 ${
                active
                  ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-bright)]"
                  : "border-[var(--border-subtle)] bg-[var(--paper)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <span className="mr-1.5 text-[var(--ink-muted)]">{node.code}</span>
              <span>{node.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Live Tabular Inspection Readout Strip (Sharp 0px Architectural Frame) */}
      <div
        aria-live="polite"
        className="mt-3 grid gap-2 border border-[var(--border-subtle)] bg-[var(--paper)] px-3.5 py-2.5 font-mono-tech text-[11px] sm:grid-cols-3 sm:gap-3"
      >
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">NODE</div>
          <div className="mt-0.5 truncate text-[var(--ink-primary)]">{activeNode.title}</div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
            CONTRACT
          </div>
          <div className="mt-0.5 truncate text-[var(--accent-bright)]">
            {activeNode.protocol} &middot; {activeNode.contract}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
            RESPONSIBILITY
          </div>
          <div className="mt-0.5 truncate text-[var(--ink-secondary)]">{activeNode.scope}</div>
        </div>
      </div>
    </figure>
  );
}
