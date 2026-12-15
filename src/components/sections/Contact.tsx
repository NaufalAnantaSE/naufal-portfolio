"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Car } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { socials } from "@/lib/data";

const EMAIL = "anantanaufal250@gmail.com";

const links = [
  { label: "Resume (EN)", href: socials.cv },
  { label: "CV (ID)", href: socials.cvId },
  { label: "LinkedIn", href: socials.linkedin },
  { label: "GitHub", href: socials.github },
  { label: "IEEE Xplore", href: socials.ieee },
  { label: "Instagram", href: socials.instagram },
];

export function Contact({ onLaunch3D }: { onLaunch3D?: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = socials.email;
    }
  };

  return (
    <footer
      id="contact"
      className="section-rule relative mx-auto max-w-6xl px-5 pb-14 pt-24 md:px-10 md:pt-32"
    >
      <Reveal>
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl font-semibold leading-[1.06] tracking-tight text-[var(--ink-primary)] md:text-5xl">
            Available for backend &amp; full-stack engineering roles
          </h2>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={socials.email}
              className="font-display text-xl font-medium text-[var(--ink-primary)] underline decoration-[var(--accent-line)] decoration-2 underline-offset-8 transition-colors hover:text-[var(--accent-bright)] md:text-2xl [overflow-wrap:anywhere]"
            >
              {EMAIL}
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="btn-secondary px-3.5 py-2 font-mono-tech text-[11px]"
              aria-live="polite"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--accent-bright)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Copy Email</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Reveal>

      {/* Clean Single-Row Channel Index */}
      <Reveal delay={0.06}>
        <nav
          aria-label="External profiles and resumes"
          className="mt-14 flex flex-wrap gap-x-8 gap-y-3 border-t border-[var(--border-subtle)] pt-8"
        >
          {links.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1 whitespace-nowrap font-mono-tech text-xs text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <span>{item.label}</span>
              <ArrowUpRight className="h-3 w-3 text-[var(--ink-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-bright)]" />
            </a>
          ))}
        </nav>
      </Reveal>

      {/* Colophon + Optional 3D Skyline Easter-Egg Launcher */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>&copy; {new Date().getFullYear()} Naufal Ananta, S.Kom.</span>
          <span>Purwokerto, Indonesia</span>
        </div>

        {onLaunch3D && (
          <button
            type="button"
            onClick={onLaunch3D}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-bright)]"
          >
            <Car className="h-3.5 w-3.5" />
            <span>Play 3D R34 Circuit</span>
          </button>
        )}
      </div>
    </footer>
  );
}
