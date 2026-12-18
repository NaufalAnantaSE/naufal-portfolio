"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, Car, Terminal } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { contactCopy } from "@/lib/copy";
import { socials } from "@/lib/data";

async function copyEmailToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea selection copy fallback
    }
  }

  if (typeof document === "undefined") return false;

  const previouslyFocused = document.activeElement as HTMLElement | null;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";

  document.body.appendChild(textarea);
  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
    previouslyFocused?.focus?.({ preventScroll: true });
  }
}

export function Contact({
  onLaunch3D,
  onOpenChat,
}: {
  onLaunch3D?: () => void;
  onOpenChat?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyEmailToClipboard(contactCopy.email);
    if (ok) {
      setCopied(true);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        resetTimerRef.current = null;
      }, 2000);
    } else {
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
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
            {contactCopy.eyebrow}
          </div>

          <h2 className="font-display mt-3 text-3xl font-semibold leading-[1.06] tracking-tight text-[var(--ink-primary)] [overflow-wrap:anywhere] md:text-5xl">
            {contactCopy.heading}
          </h2>

          <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-[var(--ink-secondary)] [overflow-wrap:anywhere] md:text-base">
            {contactCopy.subcopy}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={socials.email}
              className="font-display text-xl font-medium text-[var(--ink-primary)] underline decoration-[var(--accent-line)] decoration-2 underline-offset-8 transition-colors duration-150 hover:text-[var(--accent-bright)] [overflow-wrap:anywhere] md:text-2xl"
            >
              {contactCopy.email}
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className={`btn-secondary px-3.5 py-2 font-mono-tech text-[11px] ${
                copied ? "border-[var(--accent-line)]" : ""
              }`}
            >
              {copied ? (
                <>
                  <Check
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--accent-bright)]"
                  />
                  <span className="text-[var(--accent-bright)]">
                    {contactCopy.copiedLabel}
                  </span>
                </>
              ) : (
                <>
                  <Copy
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                  />
                  <span>{contactCopy.copyLabel}</span>
                </>
              )}
            </button>

            {onOpenChat && (
              <button
                type="button"
                onClick={onOpenChat}
                className="btn-secondary px-3.5 py-2 font-mono-tech text-[11px]"
              >
                <Terminal
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[var(--accent-bright)]"
                />
                <span>Launch Forge Terminal</span>
              </button>
            )}

            <span role="status" aria-live="polite" className="sr-only">
              {copied ? `${contactCopy.email} copied to clipboard` : ""}
            </span>
          </div>
        </div>
      </Reveal>

      {/* Clean Single-Row Channel Index */}
      <Reveal delay={0.06}>
        <nav
          aria-label={contactCopy.navAriaLabel}
          className="mt-14 flex flex-wrap gap-x-8 gap-y-3 border-t border-[var(--border-subtle)] pt-8"
        >
          {contactCopy.channels.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1 whitespace-nowrap font-mono-tech text-xs text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-primary)]"
            >
              <span>{item.label}</span>
              <ArrowUpRight
                aria-hidden="true"
                className="h-3 w-3 text-[var(--ink-muted)] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-bright)]"
              />
            </a>
          ))}
        </nav>
      </Reveal>

      {/* Colophon + Optional 3D Skyline Easter-Egg Launcher */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 font-mono-tech text-[11px] text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span suppressHydrationWarning>
            &copy; {new Date().getFullYear()} {contactCopy.colophon.name}
          </span>
          <span>{contactCopy.colophon.location}</span>
        </div>

        {onLaunch3D && (
          <button
            type="button"
            onClick={onLaunch3D}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--accent-bright)]"
          >
            <Car aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{contactCopy.colophon.circuitLauncher}</span>
          </button>
        )}
      </div>
    </footer>
  );
}
