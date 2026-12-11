"use client";

import { Menu, X, FileText, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { socials } from "@/lib/data";

const navItems = [
  { id: "about", label: "About", href: "#about" },
  { id: "stack", label: "Stack", href: "#stack" },
  { id: "work", label: "Projects", href: "#work" },
  { id: "journey", label: "Timeline", href: "#journey" },
  { id: "contact", label: "Contact", href: "#contact" },
];

export function Navbar() {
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
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 md:px-6">
      <nav
        aria-label="Primary"
        className={`flex w-full max-w-6xl items-center justify-between rounded-2xl px-4 py-2.5 transition-all duration-300 md:px-6 ${
          scrolled
            ? "hud-glass shadow-lg"
            : "border border-white/10 bg-[#0a0c10]/70 backdrop-blur-md"
        }`}
      >
        <div className="flex items-center gap-3">
          <a
            href="#top"
            className="font-mono-tech text-sm font-bold tracking-wider text-white transition-colors hover:text-[var(--accent-bright)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
          >
            NA<span className="text-[var(--accent-bright)]">//</span>ENG
          </a>
          <span className="hidden h-3.5 w-px bg-[var(--border-subtle)] sm:inline-block" />
          <span className="font-mono-tech hidden items-center gap-1.5 text-[11px] text-[var(--ink-secondary)] sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal-emerald)]" />
            Available for roles
          </span>
        </div>

        <ul className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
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
          <a
            href={socials.cv}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[var(--accent-bright)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Resume PDF</span>
          </a>
          <a
            href={socials.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-white sm:inline-flex"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/[0.04] text-white transition-colors hover:bg-white/[0.1] md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="hud-glass absolute left-3 right-3 top-16 z-50 rounded-2xl p-4 shadow-2xl md:hidden">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-white/[0.06]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3">
            <a
              href={socials.cv}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center rounded-xl bg-[var(--accent)] px-3 py-2.5 text-xs font-semibold text-white"
            >
              CV English (PDF)
            </a>
            <a
              href={socials.cvId}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center rounded-xl border border-[var(--border-strong)] bg-white/[0.04] px-3 py-2.5 text-xs font-medium text-white"
            >
              CV Indonesia (PDF)
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
