"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Terminal, X } from "lucide-react";

export interface ForgeLauncherProps {
  open: boolean;
  onOpen: () => void;
}

const HINT_COMMANDS = [
  "/summary",
  "/grpc",
  "/londri",
  "/qris",
  "neofetch",
] as const;

const CALLOUT_SESSION_KEY = "forge_launcher_hint_seen_v1";

export function ForgeLauncher({ open, onOpen }: ForgeLauncherProps) {
  const [cmdIndex, setCmdIndex] = useState(0);
  const [showCallout, setShowCallout] = useState(false);

  // Cycle terminal command preview subtly every 3.2s
  useEffect(() => {
    if (open) return;
    const id = window.setInterval(() => {
      setCmdIndex((prev) => (prev + 1) % HINT_COMMANDS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [open]);

  // One-time restrained discovery callout after preloader settles
  useEffect(() => {
    if (open) return;
    try {
      if (window.sessionStorage.getItem(CALLOUT_SESSION_KEY) === "1") {
        return;
      }
    } catch {
      // Ignore restricted sessionStorage
    }

    const showTimer = window.setTimeout(() => {
      setShowCallout(true);
    }, 2200);

    const hideTimer = window.setTimeout(() => {
      setShowCallout(false);
      try {
        window.sessionStorage.setItem(CALLOUT_SESSION_KEY, "1");
      } catch {
        // Ignore
      }
    }, 13000);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [open]);

  // Global Cmd/Ctrl + K shortcut to launch Forge Agent from anywhere
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!open) {
          setShowCallout(false);
          try {
            window.sessionStorage.setItem(CALLOUT_SESSION_KEY, "1");
          } catch {
            // Ignore
          }
          onOpen();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpen]);

  const dismissCallout = () => {
    setShowCallout(false);
    try {
      window.sessionStorage.setItem(CALLOUT_SESSION_KEY, "1");
    } catch {
      // Ignore
    }
  };

  const handleOpen = () => {
    dismissCallout();
    onOpen();
  };

  const activeCmd = HINT_COMMANDS[cmdIndex];

  return (
    <div
      className={`fixed right-4 bottom-11 z-[90] flex flex-col items-end gap-2.5 transition-[opacity,transform] duration-200 ease-out md:right-7 md:bottom-12 ${
        open
          ? "pointer-events-none translate-y-3 opacity-0"
          : "translate-y-0 opacity-100"
      }`}
    >
      {/* One-Time Editorial Terminal Discovery Callout */}
      {showCallout && !open && (
        <div
          role="status"
          className="forge-callout-enter relative flex items-start gap-2.5 border border-[#ea580c]/55 bg-[#08080c]/95 px-3 py-2 font-mono-tech text-[11px] shadow-[0_14px_38px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          <button
            type="button"
            onClick={handleOpen}
            className="group text-left focus:outline-none"
          >
            <div className="flex items-center gap-1.5 text-[9.5px] tracking-[0.08em] text-[#ea580c] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#facc15]" />
              <span>Interactive CLI · Rust/WASM</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[11.5px] font-medium text-[#f5f5f7] transition-colors group-hover:text-[#facc15]">
              <span>Ask Naufal&apos;s AI Agent</span>
              <ArrowUpRight
                aria-hidden="true"
                className="h-3 w-3 text-[#facc15] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </div>
          </button>

          <button
            type="button"
            onClick={dismissCallout}
            aria-label="Dismiss AI terminal hint"
            className="mt-0.5 p-0.5 text-[#71717a] transition-colors hover:text-[#f5f5f7]"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>

          {/* Subtle bottom-right pointer notch aligned with launcher */}
          <span
            aria-hidden="true"
            className="absolute -bottom-[5px] right-7 h-2 w-2 rotate-45 border-r border-b border-[#ea580c]/55 bg-[#08080c]"
          />
        </div>
      )}

      {/* Primary Forged-Metal Animated Terminal Dock Button */}
      <button
        type="button"
        onClick={handleOpen}
        tabIndex={open ? -1 : 0}
        aria-hidden={open}
        aria-expanded={open}
        aria-controls="forge-terminal-drawer"
        aria-label="Open Forge Agent AI Terminal (Ctrl+K)"
        className="group relative inline-flex overflow-hidden rounded-[6px] p-[1.5px] shadow-[0_14px_38px_rgba(0,0,0,0.88),0_0_24px_rgba(234,88,12,0.22)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_18px_44px_rgba(0,0,0,0.92),0_0_32px_rgba(250,204,21,0.28)] active:translate-y-0 active:scale-[0.985]"
      >
        {/* Rotating Forged Katana Perimeter Beam (Razor-sharp 1.5px bezel trace) */}
        <span
          aria-hidden="true"
          className="forge-launcher-beam pointer-events-none absolute top-1/2 left-1/2 h-[340px] w-[340px]"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, transparent 210deg, #7e22ce 245deg, #c2410c 280deg, #ea580c 315deg, #facc15 342deg, transparent 360deg)",
          }}
        />

        {/* Static fallback bronze rim so perimeter always stays crisp */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[6px] border border-[#c2410c]/55 transition-colors duration-200 group-hover:border-[#facc15]/75"
        />

        {/* Inner Obsidian Instrument Surface */}
        <span className="relative flex items-center gap-2.5 rounded-[4.5px] bg-[#09090d]/96 px-3 py-2 font-mono-tech backdrop-blur-md transition-colors duration-200 group-hover:bg-[#101016] sm:gap-3 sm:px-3.5 sm:py-2.5">
          {/* Top specular micro-highlight */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[#facc15]/45 to-transparent"
          />

          {/* Forged Icon Module with Live Radar Status Dot */}
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#ea580c]/60 bg-[#1a0b05] transition-colors duration-200 group-hover:border-[#facc15]/80 group-hover:bg-[#231006]">
            <Terminal
              aria-hidden="true"
              className="h-4 w-4 text-[#facc15] transition-transform duration-200 group-hover:scale-105"
            />
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex h-2.5 w-2.5 items-center justify-center"
            >
              <span className="forge-radar-dot absolute inline-flex h-full w-full rounded-full bg-[#facc15]" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#facc15] ring-2 ring-[#09090d]" />
            </span>
          </span>

          {/* Two-Tier Monospace Identity & Live Cycling Prompt */}
          <span className="flex flex-col items-start text-left leading-none">
            <span className="flex items-center gap-1.5">
              <span className="text-[11.5px] font-semibold tracking-[0.06em] text-[#f5f5f7] transition-colors group-hover:text-white">
                FORGE AGENT
              </span>
              <span className="border border-[#ea580c]/55 bg-[#ea580c]/20 px-1 py-[1px] text-[9px] font-semibold tracking-[0.06em] text-[#facc15]">
                AI
              </span>
            </span>

            <span className="mt-1 hidden w-[82px] items-center gap-1 text-[10.5px] text-[#a1a1aa] sm:flex">
              <span className="text-[#ea580c]">$</span>
              <span className="text-[#d4d4d8] transition-colors group-hover:text-[#facc15]">
                {activeCmd}
              </span>
              <span
                aria-hidden="true"
                className="inline-block animate-pulse text-[#facc15] motion-reduce:animate-none"
              >
                ▊
              </span>
            </span>

            <span className="mt-0.5 text-[9.5px] text-[#a1a1aa] sm:hidden">
              Ask CLI · WASM
            </span>
          </span>

          {/* Tactile Keycap Shortcut Badge (Desktop) */}
          <kbd className="ml-0.5 hidden shrink-0 items-center border border-white/15 bg-[#121218] px-1.5 py-1 text-[9.5px] font-medium tracking-[0.04em] text-[#a1a1aa] shadow-[inset_0_-1px_0_rgba(255,255,255,0.08)] transition-colors group-hover:border-[#ea580c]/60 group-hover:text-[#facc15] sm:inline-flex">
            ^K
          </kbd>
        </span>
      </button>
    </div>
  );
}
