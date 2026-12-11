"use client";

import { Menu, X, FileText, ArrowUpRight, Car, BookOpen } from "lucide-react";
import { useEffect, useState } from "react";
import { socials } from "@/lib/data";

const navItems = [
  { id: "about", label: "Profile", href: "#about" },
  { id: "stack", label: "Stack", href: "#stack" },
  { id: "work", label: "Work", href: "#work" },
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
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[var(--border-subtle)] bg-[#0b0c0e]/85 backdrop-blur-md">
      <nav
        aria-label="Primary"
        className={`mx-auto flex max-w-5xl items-center justify-between px-5 transition-all duration-200 md:px-10 ${
          scrolled ? "h-14" : "h-16"
        }`}
      >
        <div className="flex items-center gap-4">
          <a
            href="#top"
            className="text-sm font-semibold tracking-tight text-white transition-opacity hover:opacity-80"
          >
            Naufal Ananta
          </a>
          <span className="hidden h-3.5 w-px bg-[var(--border-subtle)] sm:inline-block" />
          <span className="hidden text-xs text-[var(--ink-muted)] sm:inline-block">
            Software Engineer
          </span>
        </div>

        <ul className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-white/[0.08] text-white"
                      : "text-[var(--ink-secondary)] hover:text-white"
                  }`}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          {onToggleMode && (
            <button
              type="button"
              onClick={onToggleMode}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-white sm:inline-flex"
            >
              {mode === "3d" ? (
                <>
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Reader View</span>
                </>
              ) : (
                <>
                  <Car className="h-3.5 w-3.5" />
                  <span>3D Circuit</span>
                </>
              )}
            </button>
          )}
          <a
            href={socials.cv}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0b0c0e] transition-colors hover:bg-zinc-200"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Resume</span>
          </a>
          <a
            href={socials.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-white sm:inline-flex"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-white transition-colors hover:bg-white/[0.06] md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-[var(--border-subtle)] bg-[#0b0c0e] px-5 py-4 md:hidden">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-[var(--ink-primary)] hover:bg-white/[0.05]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3">
            {onToggleMode && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onToggleMode();
                }}
                className="flex-1 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-white"
              >
                {mode === "3d" ? "Switch to Reader View" : "Launch 3D Circuit"}
              </button>
            )}
            <a
              href={socials.cvId}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-center text-xs font-medium text-[var(--ink-secondary)]"
            >
              CV Indonesia (PDF)
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
