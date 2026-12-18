"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X, FileText, Car, Layers } from "lucide-react";
import { navCopy } from "@/lib/copy";
import { socials } from "@/lib/data";

export function Navbar({
  mode = "reader",
  onToggleMode,
}: {
  mode?: "3d" | "reader";
  onToggleMode?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Hardened active-section observer: tracks band intersections, clears cleanly at Hero/#top,
  // handles short bottom Contact section, and re-syncs when experience mode changes hero height.
  useEffect(() => {
    const orderedIds = navCopy.items.map((item) => item.id);
    const sections = orderedIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!sections.length) return;

    const visibleIds = new Set<string>();
    const firstSection = sections[0];
    const lastId = orderedIds[orderedIds.length - 1];
    let rafId = 0;

    const evaluateActive = () => {
      rafId = 0;
      const firstTop = firstSection.getBoundingClientRect().top;
      const vh = window.innerHeight;

      // Clear active indicator cleanly when scrolled back into Hero / #top region
      if (firstTop > vh * 0.42) {
        setActiveId((prev) => (prev === "" ? prev : ""));
        return;
      }

      // Snap cleanly to Contact when scrolled to the bottom of the document
      const nearBottom =
        window.scrollY + vh >= document.documentElement.scrollHeight - 24;
      if (nearBottom) {
        setActiveId((prev) => (prev === lastId ? prev : lastId));
        return;
      }

      if (visibleIds.size > 0) {
        const next = orderedIds.find((id) => visibleIds.has(id));
        if (next) {
          setActiveId((prev) => (prev === next ? prev : next));
        }
        return;
      }

      // Fallback when scrolling quickly between sections or after dynamic height change:
      // pick the last section whose top has crossed the upper activation line.
      let fallback = "";
      const activationLine = vh * 0.35;
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= activationLine) {
          fallback = el.id;
        }
      }
      setActiveId((prev) => (prev === fallback ? prev : fallback));
    };

    const scheduleEvaluate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(evaluateActive);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleIds.add(entry.target.id);
          } else {
            visibleIds.delete(entry.target.id);
          }
        }
        scheduleEvaluate();
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );

    sections.forEach((section) => observer.observe(section));
    window.addEventListener("scroll", scheduleEvaluate, { passive: true });
    window.addEventListener("resize", scheduleEvaluate, { passive: true });
    scheduleEvaluate();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleEvaluate);
      window.removeEventListener("resize", scheduleEvaluate);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mode]);

  // Hardened mobile drawer: Escape (with focus return), outside click, and >= 768px auto-close
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (headerRef.current && target && !headerRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const desktopMedia = window.matchMedia("(min-width: 768px)");
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    desktopMedia.addEventListener("change", handleMediaChange);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
      desktopMedia.removeEventListener("change", handleMediaChange);
    };
  }, [open]);

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md"
    >
      <nav
        aria-label={navCopy.ariaLabel}
        className="mx-auto flex h-[60px] max-w-6xl items-center justify-between gap-4 px-5 md:px-10"
      >
        {/* Edge-aligned Brand Monogram */}
        <a
          href="#top"
          onClick={() => setOpen(false)}
          className="group inline-flex min-w-0 items-center gap-2.5 whitespace-nowrap text-sm font-semibold tracking-tight text-[var(--ink-primary)] transition-opacity duration-150 hover:opacity-90"
        >
          <span className="font-mono-tech inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--surface-1)] text-[10px] font-semibold tracking-wider text-[var(--ink-primary)] transition-colors duration-150 group-hover:border-[var(--accent-line)] group-hover:text-[var(--accent-bright)]">
            {navCopy.monogram}
          </span>
          <span className="font-display truncate">{navCopy.brandName}</span>
        </a>

        {/* Single-Line Center Navigation */}
        <ul className="hidden h-full items-center gap-6 md:flex">
          {navCopy.items.map((item) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id} className="relative flex h-full items-center">
                <a
                  href={item.href}
                  aria-current={isActive ? "location" : undefined}
                  className={`whitespace-nowrap py-1 text-xs font-medium transition-colors duration-150 ${
                    isActive
                      ? "text-[var(--ink-primary)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {item.label}
                </a>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent-bright)]"
                  />
                )}
              </li>
            );
          })}
        </ul>

        {/* Right Controls — Strictly Max 2 Actions on Desktop + Mobile Drawer Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          {onToggleMode && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onToggleMode();
              }}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--paper)] px-2.5 py-1.5 font-mono-tech text-[11px] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] sm:inline-flex"
            >
              {mode === "3d" ? (
                <>
                  <Layers
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-bright)]"
                  />
                  <span>{navCopy.modeToggle.toEditorial}</span>
                </>
              ) : (
                <>
                  <Car
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                  />
                  <span>{navCopy.modeToggle.to3d}</span>
                </>
              )}
            </button>
          )}

          <a
            href={socials.cv}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary px-3 py-1.5 text-xs"
          >
            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{navCopy.resumeLabel}</span>
          </a>

          <button
            ref={menuButtonRef}
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--border-strong)] md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav-drawer"
            aria-label={navCopy.menuToggleAriaLabel}
          >
            {open ? (
              <X aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Menu aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer — Restrained 150ms Collapse, Zero Scroll Traps */}
      <div
        id="mobile-nav-drawer"
        aria-hidden={!open}
        className={`grid overflow-hidden bg-[var(--paper)] transition-[grid-template-rows,opacity,visibility] duration-150 ease-out md:hidden ${
          open
            ? "visible grid-rows-[1fr] border-t border-[var(--border-subtle)] opacity-100"
            : "pointer-events-none invisible grid-rows-[0fr] border-t border-transparent opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mx-auto max-w-6xl px-5 py-4">
            <ul className="divide-y divide-[var(--border-subtle)]">
              {navCopy.items.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      aria-current={isActive ? "location" : undefined}
                      onClick={() => setOpen(false)}
                      className={`flex items-center justify-between py-3 text-sm font-medium transition-colors duration-150 ${
                        isActive
                          ? "text-[var(--accent-bright)]"
                          : "text-[var(--ink-primary)] hover:text-[var(--accent-bright)]"
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 bg-[var(--accent-bright)]"
                        />
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex flex-wrap gap-2">
              {onToggleMode && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onToggleMode();
                  }}
                  className="btn-secondary flex-1 px-3 py-2.5 text-xs"
                >
                  {mode === "3d"
                    ? navCopy.modeToggle.toEditorialMobile
                    : navCopy.modeToggle.to3dMobile}
                </button>
              )}
              <a
                href={socials.cvId}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="btn-secondary flex-1 px-3 py-2.5 text-xs"
              >
                {navCopy.cvIdMobileLabel}
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
