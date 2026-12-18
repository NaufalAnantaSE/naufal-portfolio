"use client";

import { useState } from "react";
import { projectsCopy } from "@/lib/copy";

type PayloadCheckpoint = {
  id: "1kb" | "10kb" | "100kb" | "1mb";
  tick: string;
  buttonLabel: string;
  x: number;
  grpcY: number;
  restY: number;
  hitX: number;
  hitW: number;
  isThreshold?: boolean;
  regime: string;
  grpcNote: string;
  restNote: string;
};

const { chart } = projectsCopy.benchmark;

const CHECKPOINTS: readonly PayloadCheckpoint[] = [
  {
    id: "1kb",
    tick: chart.payloadTicks[0] ?? "1 KB",
    buttonLabel: "1 KB",
    x: 28,
    grpcY: 84,
    restY: 96,
    hitX: 0,
    hitW: 92,
    regime: "Small-payload binary edge",
    grpcNote: "HTTP/2 + Protobuf compact encode",
    restNote: "HTTP/1.1 + JSON baseline",
  },
  {
    id: "10kb",
    tick: chart.payloadTicks[1] ?? "10 KB",
    buttonLabel: "10 KB",
    x: 154,
    grpcY: 62.25,
    restY: 87.75,
    hitX: 92,
    hitW: 126,
    regime: "Mid-payload throughput spread",
    grpcNote: "HPACK + binary framing widens lead",
    restNote: "JSON serialization overhead climbs",
  },
  {
    id: "100kb",
    tick: chart.payloadTicks[2] ?? "100 KB",
    buttonLabel: chart.thresholdLabel,
    x: 282,
    grpcY: 60,
    restY: 90,
    hitX: 218,
    hitW: 144,
    isThreshold: true,
    regime: "HTTP/2 TCP HoL tipping point",
    grpcNote: "Single-TCP stream contention onset",
    restNote: "Parallel HTTP/1.1 sockets buffer HoL",
  },
  {
    id: "1mb",
    tick: chart.payloadTicks[3] ?? "1 MB",
    buttonLabel: "1 MB",
    x: 444,
    grpcY: 30,
    restY: 108,
    hitX: 362,
    hitW: 98,
    regime: "Large-payload serialization (1 MB)",
    grpcNote: "Binary Protobuf framing over HTTP/2",
    restNote: "Larger JSON stringify / parse overhead",
  },
];

export function GrpcTufteChart() {
  const [selectedIdx, setSelectedIdx] = useState(2);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const activeIdx = hoveredIdx ?? selectedIdx;
  const activeCp = CHECKPOINTS[activeIdx] ?? CHECKPOINTS[2];

  return (
    <figure className="mt-6 border-t border-[var(--border-subtle)] pt-5">
      <div className="mb-3 flex items-center justify-between gap-2 font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <span>{chart.figureIndex}</span>
        <span className="text-[var(--accent-bright)]">{chart.peakTag}</span>
      </div>

      <svg
        viewBox="0 0 460 156"
        className="h-auto w-full select-none"
        role="img"
        aria-label={chart.ariaLabel}
        onMouseLeave={() => setHoveredIdx(null)}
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

        {/* Permanent 100 KB HoL Tipping Point reference line */}
        <line
          x1="282"
          y1="16"
          x2="282"
          y2="126"
          stroke={activeCp.isThreshold ? "#ea580c" : "rgba(234,88,12,0.58)"}
          strokeDasharray="3 3"
          strokeWidth={activeCp.isThreshold ? "1.5" : "1"}
        />
        <text
          x="212"
          y="24"
          fill={activeCp.isThreshold ? "#facc15" : "#ea580c"}
          fontSize="9.5"
          fontFamily="var(--font-plex-mono), ui-monospace, monospace"
        >
          {chart.thresholdLabel}
        </text>

        {/* Active Checkpoint Vertical Guide */}
        <line
          x1={activeCp.x}
          y1="16"
          x2={activeCp.x}
          y2="126"
          stroke={activeCp.isThreshold ? "#ea580c" : "rgba(250,204,21,0.52)"}
          strokeWidth="1.25"
        />

        {/* Delta Span Connector between gRPC and REST at Active Checkpoint */}
        <line
          x1={activeCp.x}
          y1={activeCp.grpcY}
          x2={activeCp.x}
          y2={activeCp.restY}
          stroke={activeCp.isThreshold ? "#ea580c" : "#facc15"}
          strokeWidth="1.5"
          strokeOpacity="0.8"
        />

        {/* REST baseline curve (Twilight Violet) */}
        <path
          d="M 28 96 C 110 88, 196 84, 282 90 C 348 94, 398 104, 444 108"
          fill="none"
          stroke="#a855f7"
          strokeWidth="1.65"
        />

        {/* gRPC primary curve (Forged Gold) */}
        <path
          d="M 28 84 C 110 66, 196 52, 282 60 C 348 54, 398 38, 444 30"
          fill="none"
          stroke="#facc15"
          strokeWidth="2.3"
        />

        {/* Checkpoint markers */}
        {CHECKPOINTS.map((cp, idx) => {
          const isCurrent = idx === activeIdx;
          return (
            <g key={cp.id}>
              <circle
                cx={cp.x}
                cy={cp.grpcY}
                r={isCurrent ? 4.4 : cp.isThreshold ? 3.2 : 2.3}
                fill={cp.isThreshold ? "#ea580c" : "#facc15"}
                stroke={isCurrent ? "#f5f5f7" : cp.isThreshold ? "#facc15" : "none"}
                strokeWidth={isCurrent ? "1.3" : "1"}
              />
              <circle
                cx={cp.x}
                cy={cp.restY}
                r={isCurrent ? 4 : 2.2}
                fill="#a855f7"
                stroke={isCurrent ? "#f5f5f7" : "none"}
                strokeWidth={isCurrent ? "1.2" : "0"}
              />
            </g>
          );
        })}

        {/* Inline curve labels */}
        <text
          x="356"
          y="20"
          fill="#facc15"
          fontSize="10"
          fontWeight="600"
          fontFamily="var(--font-plex-mono), ui-monospace, monospace"
        >
          {chart.grpcLabel}
        </text>
        <text
          x="348"
          y="120"
          fill="#a855f7"
          fontSize="9.5"
          fontFamily="var(--font-plex-mono), ui-monospace, monospace"
        >
          {chart.restLabel}
        </text>

        {/* X-Axis payload ticks */}
        {CHECKPOINTS.map((cp, idx) => {
          const isCurrent = idx === activeIdx;
          const anchor = idx === 0 ? "start" : idx === CHECKPOINTS.length - 1 ? "end" : "middle";
          return (
            <text
              key={cp.id}
              x={cp.x}
              y="144"
              textAnchor={anchor}
              fill={isCurrent ? "#facc15" : cp.isThreshold ? "#ea580c" : "#82828c"}
              fontSize="9.5"
              fontWeight={isCurrent ? "600" : "500"}
              fontFamily="var(--font-plex-mono), ui-monospace, monospace"
            >
              {cp.tick}
            </text>
          );
        })}

        {/* Direct pointer hit regions across the 4 payload zones */}
        {CHECKPOINTS.map((cp, idx) => (
          <rect
            key={`hit-${cp.id}`}
            x={cp.hitX}
            y="8"
            width={cp.hitW}
            height="144"
            fill="transparent"
            className="cursor-pointer"
            onMouseEnter={() => setHoveredIdx(idx)}
            onClick={() => setSelectedIdx(idx)}
          />
        ))}
      </svg>

      {/* Keyboard-Accessible Payload Checkpoint Controls */}
      <div
        role="group"
        aria-label="Inspect benchmark payload checkpoint"
        className="mt-3 flex flex-wrap gap-1.5"
      >
        {CHECKPOINTS.map((cp, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={cp.id}
              type="button"
              aria-pressed={selectedIdx === idx}
              onClick={() => setSelectedIdx(idx)}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setSelectedIdx(idx)}
              className={`rounded-[4px] border px-2 py-1 font-mono-tech text-[10.5px] transition-colors duration-150 ${
                isActive
                  ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-bright)]"
                  : "border-[var(--border-subtle)] bg-[var(--paper)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {cp.buttonLabel}
            </button>
          );
        })}
      </div>

      {/* Compact Tabular Mono Metric Readout Bar (Sharp 0px Frame) */}
      <div
        aria-live="polite"
        className="mt-2.5 border border-[var(--border-subtle)] bg-[var(--paper)] px-3 py-2.5 font-mono-tech text-[11px]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-1.5">
          <span className="text-[var(--ink-primary)]">
            PAYLOAD {activeCp.tick}
          </span>
          <span
            className={
              activeCp.isThreshold
                ? "text-[var(--accent-mid)]"
                : "text-[var(--accent-bright)]"
            }
          >
            {activeCp.regime}
          </span>
        </div>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2 sm:gap-3">
          <div className="min-w-0">
            <span className="text-[#facc15]">gRPC:</span>{" "}
            <span className="text-[var(--ink-secondary)]">{activeCp.grpcNote}</span>
          </div>
          <div className="min-w-0">
            <span className="text-[#a855f7]">REST:</span>{" "}
            <span className="text-[var(--ink-secondary)]">{activeCp.restNote}</span>
          </div>
        </div>
      </div>
    </figure>
  );
}
