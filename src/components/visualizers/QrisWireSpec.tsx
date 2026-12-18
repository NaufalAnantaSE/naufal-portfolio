"use client";

import { useState } from "react";
import { projectsCopy } from "@/lib/copy";

type FrameTag = "01" | "54" | "63";

type FrameDetail = {
  operation: string;
  beforeBytes: string;
  afterBytes: string;
  summary: string;
};

const FRAME_DETAILS: Record<FrameTag, FrameDetail> = {
  "01": {
    operation: "BYTE MUTATION",
    beforeBytes: "01 02 11",
    afterBytes: "01 02 12",
    summary: "Flips Point of Initiation from static merchant QR (11) to dynamic single-use (12).",
  },
  "54": {
    operation: "TLV INJECTION",
    beforeBytes: "[ABSENT]",
    afterBytes: "54 06 150000",
    summary: "Splices exact IDR transaction amount TLV field before Tag 58 without server state.",
  },
  "63": {
    operation: "CRC16 RECALC",
    beforeBytes: "63 04 [OLD]",
    afterBytes: "63 04 A7C2",
    summary: "Recomputes CRC16-CCITT (Poly 0x1021, Init 0xFFFF) across full payload through 6304.",
  },
};

const { wireSpec } = projectsCopy.qris;

export function QrisWireSpec() {
  const [selectedTag, setSelectedTag] = useState<FrameTag>("54");

  const activeFrame =
    wireSpec.frames.find((f) => f.tag === selectedTag) ?? wireSpec.frames[1] ?? wireSpec.frames[0];
  const detail = FRAME_DETAILS[selectedTag];

  const segmentClass = (tag: FrameTag) =>
    selectedTag === tag
      ? "bg-[var(--accent-soft)] text-[var(--accent-bright)] border-b border-[var(--accent-mid)] px-1"
      : "text-[var(--ink-secondary)] px-0.5";

  return (
    <figure className="mt-6 border-t border-[var(--border-subtle)] pt-5">
      <div className="mb-3 flex items-center justify-between gap-2 font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <span>{wireSpec.headerLeft}</span>
        <span>{wireSpec.headerRight}</span>
      </div>

      {/* Interactive Selectable EMVCo TLV Frames */}
      <div
        role="group"
        aria-label="Inspect EMVCo TLV wire mutation frame"
        className="space-y-1.5 font-mono-tech text-xs"
      >
        {wireSpec.frames.map((f) => {
          const tag = f.tag as FrameTag;
          const isSelected = selectedTag === tag;
          return (
            <button
              key={f.tag}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedTag(tag)}
              className={`flex w-full flex-wrap items-baseline justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-left transition-colors duration-150 ${
                isSelected
                  ? "border-[var(--accent-line)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-subtle)] bg-[var(--paper)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-1)]"
              }`}
            >
              <div className="flex items-baseline gap-2">
                <span className={isSelected ? "text-[var(--accent-mid)]" : "text-[var(--ink-muted)]"}>
                  T{f.tag}
                </span>
                <span className="text-[var(--ink-muted)]">L{f.len}</span>
                <span className="font-medium text-[var(--accent-bright)]">{f.val}</span>
              </div>
              <span
                className={`text-[11px] ${
                  isSelected ? "text-[var(--ink-primary)]" : "text-[var(--ink-secondary)]"
                }`}
              >
                {f.desc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Restrained Monospace Wire-Preview Strip (Sharp 0px Architectural Frame) */}
      <div
        aria-live="polite"
        className="mt-3 border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-2.5 font-mono-tech text-[11px]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-1.5">
          <span className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
            WIRE PREVIEW &middot; T{activeFrame.tag}
          </span>
          <span className="text-[10px] uppercase tracking-wider text-[#ea580c]">
            {detail.operation}
          </span>
        </div>

        {/* Highlighted EMVCo Payload Sequence (wraps cleanly without scrolling at 360px) */}
        <div className="mt-2 flex flex-wrap items-baseline gap-y-1 border border-[var(--border-subtle)] bg-[var(--paper)] px-2.5 py-1.5 text-[10.5px] leading-relaxed [overflow-wrap:anywhere]">
          <span className="text-[var(--ink-muted)]">000201</span>
          <span className={segmentClass("01")}>010212</span>
          <span className="text-[var(--ink-muted)]">&hellip;</span>
          <span className={segmentClass("54")}>5406150000</span>
          <span className="text-[var(--ink-muted)]">5802ID&hellip;</span>
          <span className={segmentClass("63")}>6304A7C2</span>
        </div>

        {/* Exact Byte Mutation Diff */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px]">
          <span className="text-[#a855f7]">{detail.beforeBytes}</span>
          <span className="text-[var(--ink-muted)]" aria-hidden="true">
            &rarr;
          </span>
          <span className="font-medium text-[#facc15]">{detail.afterBytes}</span>
        </div>

        <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--ink-secondary)]">
          {detail.summary}
        </p>
      </div>
    </figure>
  );
}
