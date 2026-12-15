"use client";

import { useEffect, useState } from "react";

type Phase = "loading" | "exiting" | "unmounted";

export function Preloader() {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("loading");

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;
    let assetsReady = false;
    let rafId = 0;
    let exitTimer: number | undefined;
    let unmountTimer: number | undefined;

    const markAssetsReady = () => {
      assetsReady = true;
      if (!cancelled) setReady(true);
    };

    // Wait for real content readiness: fonts + full document load + 2 painted frames (canvas ready)
    const fontsPromise =
      typeof document !== "undefined" && "fonts" in document
        ? document.fonts.ready.catch(() => undefined)
        : Promise.resolve();

    const loadPromise =
      typeof document !== "undefined" && document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            window.addEventListener("load", () => resolve(), { once: true });
          });

    const paintPromise = new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve());
      });
    });

    const safetyTimeout = window.setTimeout(markAssetsReady, 2800);

    Promise.all([fontsPromise, loadPromise, paintPromise]).then(() => {
      window.clearTimeout(safetyTimeout);
      markAssetsReady();
    });

    const startTime = performance.now();
    const minDuration = reduced ? 120 : 850;
    let displayValue = 0;

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const timeFrac = Math.min(1, elapsed / minDuration);
      const easedTime = 1 - Math.pow(1 - timeFrac, 3);

      // Smoothly approach 88% while waiting for fonts/assets, then finish swiftly to 100% once ready
      const target = assetsReady ? Math.max(88, easedTime * 100) : Math.min(88, easedTime * 88);
      displayValue += (target - displayValue) * (assetsReady ? 0.24 : 0.14);

      if (assetsReady && timeFrac >= 1 && displayValue >= 99.2) {
        setProgress(100);
        window.scrollTo({ top: 0, behavior: "instant" });
        exitTimer = window.setTimeout(() => {
          if (cancelled) return;
          setPhase("exiting");
          unmountTimer = window.setTimeout(() => {
            if (!cancelled) setPhase("unmounted");
          }, reduced ? 40 : 480);
        }, reduced ? 20 : 140);
        return;
      }

      setProgress(Math.min(99, Math.round(displayValue)));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimeout);
      if (exitTimer) window.clearTimeout(exitTimer);
      if (unmountTimer) window.clearTimeout(unmountTimer);
      cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (phase === "loading") {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [phase]);

  if (phase === "unmounted") return null;

  const isExiting = phase === "exiting";

  return (
    <div
      data-lenis-prevent
      role="status"
      aria-live="polite"
      aria-label={ready ? "Portfolio ready" : "Loading portfolio assets"}
      aria-hidden={isExiting}
      className={`fixed inset-0 z-[120] flex flex-col justify-between bg-[#050506] px-6 py-6 transition-all duration-500 ease-out md:px-10 md:py-8 ${
        isExiting ? "pointer-events-none -translate-y-2 opacity-0" : "translate-y-0 opacity-100"
      }`}
    >
      {/* Top Row */}
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between font-mono-tech text-[11px] text-[#71717a]">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-white/15 bg-[#0b0b0e] text-[10px] font-semibold tracking-wider text-[#f5f5f7]">
            NA
          </span>
          <span className="text-[#a1a1aa]">NAUFAL ANANTA</span>
        </div>
        <span>PORTFOLIO &middot; 2026</span>
      </div>

      {/* Center Minimal Forge Counter & Blade-Draw Bar */}
      <div className="mx-auto flex w-full max-w-sm flex-col items-center">
        <div className="font-display text-6xl font-semibold leading-none tracking-[-0.04em] text-[#f5f5f7] tabular-nums md:text-7xl">
          {String(progress).padStart(3, "0")}
          <span className="ml-1 font-mono-tech text-xl font-normal text-[#facc15] md:text-2xl">
            %
          </span>
        </div>

        {/* 2px Katana Forged Progress Bar (Purple -> Dark Orange -> Yellow) */}
        <div className="relative mt-6 h-[2px] w-full overflow-hidden bg-white/10">
          <div
            className="h-full origin-left bg-gradient-to-r from-[#7c3aed] via-[#ea580c] to-[#facc15]"
            style={{
              transform: `scaleX(${Math.max(0.02, progress / 100)})`,
              transition: "transform 80ms linear",
            }}
          />
        </div>

        <div className="mt-3.5 flex w-full items-center justify-between font-mono-tech text-[10px] tracking-[0.14em] text-[#71717a]">
          <span>{progress >= 100 ? "READY" : "LOADING CONTENT"}</span>
          <span className="text-[#a1a1aa]">KATANA.SEQ</span>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between font-mono-tech text-[10px] tracking-[0.14em] text-[#71717a]">
        <span>PURWOKERTO, ID</span>
        <span>NAUFALANANTA.SOFTWARE</span>
      </div>
    </div>
  );
}
