"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Layers } from "lucide-react";
import {
  SmoothScrollProvider,
  useSmoothScroll,
} from "@/components/providers/SmoothScrollProvider";
import { Preloader } from "@/components/ui/Preloader";
import { Navbar } from "@/components/ui/Navbar";
import { ScrollTelemetryHero } from "@/components/sections/ScrollTelemetryHero";
import { Projects } from "@/components/sections/Projects";
import { About } from "@/components/sections/About";
import { TechStack } from "@/components/sections/TechStack";
import { Timeline } from "@/components/sections/Timeline";
import { GithubSection } from "@/components/sections/GithubSection";
import { Contact } from "@/components/sections/Contact";
import { ForgeLauncher } from "@/components/chat/ForgeLauncher";
import { ForgeAssistant } from "@/components/chat/ForgeAssistant";

type ExperienceMode = "editorial" | "3d";

const Exit3DContext = createContext<(() => void) | null>(null);

function WorldLoadingShell() {
  const onBackToEditorial = useContext(Exit3DContext);

  return (
    <section
      id="top"
      aria-label="Loading interactive 3D R34 Circuit"
      aria-busy="true"
      className="relative flex h-[100dvh] min-h-[600px] w-full flex-col justify-between bg-[var(--paper)] px-5 pt-[84px] pb-8 md:px-10"
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-[var(--border-subtle)] pb-4 font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <span>3D CIRCUIT &middot; WEBGL ENGINE</span>
        <span className="text-[var(--accent-bright)]">CHUNK LOADING</span>
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="glass-plate p-6 md:p-8">
          <div className="flex items-center justify-between font-mono-tech text-[11px] text-[var(--ink-muted)]">
            <span>GT-R R34 TIME ATTACK</span>
            <span className="text-[var(--accent-mid)]">ON-DEMAND</span>
          </div>

          <h1 className="font-display mt-3 text-xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-2xl">
            Initializing 3D Circuit
          </h1>

          <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Loading Three.js WebGL renderer and procedural track geometry on demand. Press Escape
            or return anytime to continue reading the monograph.
          </p>

          <div
            className="mt-5 h-[2px] w-full overflow-hidden bg-[var(--border-subtle)]"
            role="progressbar"
            aria-label="Loading 3D engine"
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full w-2/5 bg-gradient-to-r from-[#7c3aed] via-[#ea580c] to-[#facc15]" />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
            <span className="font-mono-tech text-[10.5px] text-[var(--ink-muted)]">
              [ESC] RETURN
            </span>
            {onBackToEditorial && (
              <button
                type="button"
                onClick={onBackToEditorial}
                className="btn-secondary px-3.5 py-2 text-xs"
              >
                <Layers className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
                <span>Back to Scrollytelling</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl items-center justify-between border-t border-[var(--border-subtle)] pt-4 font-mono-tech text-[10.5px] text-[var(--ink-muted)]">
        <span>CODE-SPLIT 3D BUNDLE</span>
        <span>NAUFALANANTA.SOFTWARE</span>
      </div>
    </section>
  );
}

const LazyWorldExperience = dynamic(
  () => import("@/components/three/WorldExperience").then((mod) => mod.WorldExperience),
  {
    ssr: false,
    loading: () => <WorldLoadingShell />,
  }
);

function PortfolioShellInner() {
  const [mode, setMode] = useState<ExperienceMode>("editorial");
  const [chatOpen, setChatOpen] = useState(false);
  const { scrollTo, resize } = useSmoothScroll();

  const handleToggleMode = useCallback(
    (nextMode: ExperienceMode) => {
      setMode(nextMode);
      scrollTo(0, { immediate: true });
      if (typeof window !== "undefined") {
        requestAnimationFrame(() => resize());
      }
    },
    [scrollTo, resize]
  );

  const handleExit3D = useCallback(() => {
    handleToggleMode("editorial");
  }, [handleToggleMode]);

  const handleOpenChat = useCallback(() => {
    setChatOpen(true);
  }, []);

  useEffect(() => {
    if (mode !== "3d" || chatOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleExit3D();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, chatOpen, handleExit3D]);

  return (
    <Exit3DContext.Provider value={handleExit3D}>
      <Preloader />
      <Navbar
        mode={mode === "3d" ? "3d" : "reader"}
        onToggleMode={() => handleToggleMode(mode === "3d" ? "editorial" : "3d")}
      />
      <main id="main-content" className="relative z-10">
        {mode === "3d" ? (
          <LazyWorldExperience onSwitchToReader={handleExit3D} />
        ) : (
          <ScrollTelemetryHero />
        )}
        <Projects />
        <About />
        <TechStack />
        <Timeline />
        <GithubSection />
        <Contact
          onLaunch3D={() => handleToggleMode("3d")}
          onOpenChat={handleOpenChat}
        />
      </main>
      <ForgeLauncher open={chatOpen} onOpen={handleOpenChat} />
      <ForgeAssistant open={chatOpen} onOpenChange={setChatOpen} />
    </Exit3DContext.Provider>
  );
}

export function PortfolioShell() {
  return (
    <SmoothScrollProvider>
      <PortfolioShellInner />
    </SmoothScrollProvider>
  );
}
