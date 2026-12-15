"use client";

import { Menu, X, FileText, Car, Layers } from "lucide-react";
import { useEffect, useState } from "react";
import { socials } from "@/lib/data";

const navItems = [
  { id: "work", label: "Work", href: "#work" },
  { id: "about", label: "Profile", href: "#about" },
  { id: "stack", label: "Stack", href: "#stack" },
  { id: "journey", label: "Experience", href: "#journey" },
  { id: "contact", label: "Contact", href: "#contact" },
];

export function Navbar({
  mode = "reader",
  onToggleMode,
}: {
  mode?: "3d" | "reader";
  onToggleMode?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const sections = navItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!sections.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    sections.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--surface-glass)] backdrop-blur-md">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-[60px] max-w-6xl items-center justify-between gap-4 px-5 md:px-10"
      >
        {/* Edge-aligned Brand Monogram */}
        <a
          href="#top"
          className="group inline-flex items-center gap-2.5 whitespace-nowrap text-sm font-semibold tracking-tight text-[var(--ink-primary)] transition-opacity hover:opacity-90"
        >
          <span className="font-mono-tech inline-flex h-6 w-6 items-center justify-center rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-1)] text-[10px] font-semibold tracking-wider text-[var(--ink-primary)] transition-colors group-hover:border-[var(--accent-line)] group-hover:text-[var(--accent-bright)]">
            NA
          </span>
          <span className="font-display">Naufal Ananta</span>
        </a>

        {/* Single-Line Center Navigation */}
        <ul className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={item.href}
                  className={`relative whitespace-nowrap py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? "text-[var(--ink-primary)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[var(--accent-bright)]"
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Right Controls — Max 2 Focused Actions */}
        <div className="flex items-center gap-2">
          {onToggleMode && (
            <button
              type="button"
              onClick={onToggleMode}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-tech text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] sm:inline-flex"
            >
              {mode === "3d" ? (
                <>
                  <Layers className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
                  <span>Scrollytelling</span>
                </>
              ) : (
                <>
                  <Car className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>3D Circuit</span>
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
            <FileText className="h-3.5 w-3.5" />
            <span>Resume</span>
          </a>

          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--paper)] px-5 py-4 md:hidden">
          <ul className="divide-y divide-[var(--border-subtle)]">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block py-3 text-sm font-medium text-[var(--ink-primary)]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            {onToggleMode && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onToggleMode();
                }}
                className="btn-secondary flex-1 py-2.5 text-xs"
              >
                {mode === "3d" ? "Back to Scrollytelling" : "3D Circuit Mode"}
              </button>
            )}
            <a
              href={socials.cvId}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary flex-1 py-2.5 text-xs"
            >
              CV ID (PDF)
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
