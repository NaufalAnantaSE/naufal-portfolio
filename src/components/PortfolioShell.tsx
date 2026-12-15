"use client";

import { useState } from "react";
import { WorldExperience } from "@/components/three/WorldExperience";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { Preloader } from "@/components/ui/Preloader";
import { Navbar } from "@/components/ui/Navbar";
import { ScrollTelemetryHero } from "@/components/sections/ScrollTelemetryHero";
import { Projects } from "@/components/sections/Projects";
import { About } from "@/components/sections/About";
import { TechStack } from "@/components/sections/TechStack";
import { Timeline } from "@/components/sections/Timeline";
import { GithubSection } from "@/components/sections/GithubSection";
import { Contact } from "@/components/sections/Contact";

type ExperienceMode = "editorial" | "3d";

export function PortfolioShell() {
  const [mode, setMode] = useState<ExperienceMode>("editorial");

  const handleToggleMode = (nextMode: ExperienceMode) => {
    setMode(nextMode);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  return (
    <SmoothScrollProvider>
      <Preloader />
      <Navbar
        mode={mode === "3d" ? "3d" : "reader"}
        onToggleMode={() => handleToggleMode(mode === "3d" ? "editorial" : "3d")}
      />
      <main className="relative z-10">
        {mode === "3d" ? (
          <WorldExperience onSwitchToReader={() => handleToggleMode("editorial")} />
        ) : (
          <ScrollTelemetryHero />
        )}
        <Projects />
        <About />
        <TechStack />
        <Timeline />
        <GithubSection />
        <Contact onLaunch3D={() => handleToggleMode("3d")} />
      </main>
    </SmoothScrollProvider>
  );
}
