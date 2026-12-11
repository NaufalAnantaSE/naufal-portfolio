"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Car, BookOpen, FileText, ArrowDown } from "lucide-react";
import { WorldExperience } from "@/components/three/WorldExperience";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { Navbar } from "@/components/ui/Navbar";
import { About } from "@/components/sections/About";
import { TechStack } from "@/components/sections/TechStack";
import { Projects } from "@/components/sections/Projects";
import { Timeline } from "@/components/sections/Timeline";
import { GithubSection } from "@/components/sections/GithubSection";
import { Contact } from "@/components/sections/Contact";
import { socials } from "@/lib/data";

type ExperienceMode = "gate" | "3d" | "reader";

function EntryGate({
  onSelectMode,
}: {
  onSelectMode: (mode: "3d" | "reader") => void;
}) {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const duration = 950;
    let fontsLoaded = false;

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        fontsLoaded = true;
      });
    } else {
      fontsLoaded = true;
    }

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - t, 3);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (t < 1 || !fontsLoaded) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        window.setTimeout(() => setReady(true), 220);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-[var(--paper)] px-6 py-8 md:px-12 md:py-10"
      role="dialog"
      aria-modal="true"
      aria-label="Choose portfolio experience mode"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
        <span className="font-mono-tech text-xs tracking-wider text-[var(--ink-secondary)]">
          Naufal Ananta, S.Kom.
        </span>
        <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
          {ready ? "Ready" : `Loading ${String(progress).padStart(3, "0")}%`}
        </span>
      </div>

      <div className="mx-auto w-full max-w-2xl">
        {!ready ? (
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--ink-muted)]">
              Initializing Portfolio
            </p>
            <div className="mt-4 flex items-baseline justify-between">
              <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
                Naufal Ananta
              </h1>
              <span className="font-mono-tech text-3xl font-medium text-white md:text-4xl">
                {progress}%
              </span>
            </div>
            <div className="mt-5 h-px w-full bg-[var(--border-subtle)]">
              <div
                className="h-full bg-white transition-[width] duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-4 text-xs text-[var(--ink-muted)]">
              Preparing typography, project schematics, and 3D WebGL circuit assets.
            </p>
          </div>
        ) : (
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[var(--ink-muted)]">
              Select Viewing Mode
            </p>
            <h1 className="mt-3 text-2xl font-semibold leading-snug tracking-tight text-white md:text-4xl">
              How would you like to explore the portfolio?
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--ink-secondary)]">
              You can drive the interactive Nissan Skyline GT-R R34 test circuit or go straight to
              the lightweight reading view. You can switch anytime from the header.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onSelectMode("3d")}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--surface-1)] p-5 text-left transition-colors hover:bg-[var(--surface-2)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Car className="h-5 w-5 text-white" />
                    <ArrowRight className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-white">
                    Interactive 3D Circuit
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Drive the R34 Skyline around the track, drift corners, knock cones, and stop at
                    pit bays to jump to sections.
                  </p>
                </div>
                <span className="mt-5 inline-block text-xs font-semibold text-white">
                  Launch 3D Experience &rarr;
                </span>
              </button>

              <button
                type="button"
                onClick={() => onSelectMode("reader")}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <BookOpen className="h-5 w-5 text-[var(--ink-secondary)] group-hover:text-white" />
                    <ArrowRight className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-white">
                    Reading Mode Only
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Skip WebGL rendering completely and read the profile, IEEE Xplore study,
                    projects, and CV directly.
                  </p>
                </div>
                <span className="mt-5 inline-block text-xs font-medium text-[var(--ink-secondary)] group-hover:text-white">
                  Read Portfolio &rarr;
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <span>Purwokerto, Indonesia</span>
        <span>Backend &amp; Full-Stack Engineer</span>
      </div>
    </div>
  );
}

function ReaderHero({ onSwitchTo3D }: { onSwitchTo3D: () => void }) {
  return (
    <section id="top" className="mx-auto max-w-5xl px-6 pb-20 pt-32 md:px-10 md:pb-24 md:pt-40">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="eyebrow">Software Engineer &middot; Purwokerto, Indonesia</span>
        <button
          type="button"
          onClick={onSwitchTo3D}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-white"
        >
          <Car className="h-3.5 w-3.5" />
          <span>Switch to 3D Circuit</span>
        </button>
      </div>

      <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-white md:text-6xl">
        Naufal Ananta, S.Kom.
      </h1>
      <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] md:text-lg">
        Backend and full-stack software engineer, Telkom University graduate (GPA 3.52), and
        first-author IEEE Xplore presenter building multi-role transactional systems, payment
        gateways, and containerized microservices.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <a
          href="#work"
          className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-[#0b0c0e] transition-colors hover:bg-zinc-200"
        >
          <span>Selected Work</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
        <a
          href={socials.cv}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
        >
          <FileText className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
          <span>Resume EN (PDF)</span>
        </a>
        <a
          href={socials.cvId}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-white"
        >
          <span>CV ID (PDF)</span>
        </a>
      </div>
    </section>
  );
}

export function PortfolioShell() {
  const [mode, setMode] = useState<ExperienceMode>("gate");

  const handleSelectMode = (nextMode: "3d" | "reader") => {
    setMode(nextMode);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  return (
    <>
      {mode === "gate" && <EntryGate onSelectMode={handleSelectMode} />}

      <SmoothScrollProvider>
        <Navbar
          mode={mode === "gate" ? "reader" : mode}
          onToggleMode={() => handleSelectMode(mode === "3d" ? "reader" : "3d")}
        />
        <main className="relative z-10">
          {mode === "3d" ? (
            <WorldExperience onSwitchToReader={() => handleSelectMode("reader")} />
          ) : (
            <ReaderHero onSwitchTo3D={() => handleSelectMode("3d")} />
          )}
          <About />
          <TechStack />
          <Projects />
          <Timeline />
          <GithubSection />
          <Contact />
        </main>
      </SmoothScrollProvider>
    </>
  );
}
