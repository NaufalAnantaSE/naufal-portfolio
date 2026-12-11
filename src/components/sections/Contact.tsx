"use client";

import { Mail, ArrowUpRight, FileText, BookOpen } from "lucide-react";
import { Github, Linkedin, Instagram } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { socials } from "@/lib/data";

const channels = [
  {
    icon: Mail,
    label: "Email",
    value: "anantanaufal250@gmail.com",
    href: socials.email,
    primary: true,
  },
  {
    icon: Linkedin,
    label: "LinkedIn",
    value: "in/naufal-ananta04",
    href: socials.linkedin,
  },
  {
    icon: Github,
    label: "GitHub",
    value: "@NaufalAnantaSE",
    href: socials.github,
  },
  {
    icon: BookOpen,
    label: "IEEE Xplore",
    value: "Doc #11804203",
    href: socials.ieee,
  },
  {
    icon: FileText,
    label: "Resume (EN)",
    value: "CV_Naufal_Ananta.pdf",
    href: socials.cv,
  },
  {
    icon: Instagram,
    label: "Instagram",
    value: "@naufal_ananta_",
    href: socials.instagram,
  },
];

export function Contact() {
  return (
    <section
      id="contact"
      className="section-rule relative overflow-hidden px-5 py-24 md:px-10 md:py-32"
    >
      <div className="tech-grid-bg pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative mx-auto max-w-6xl">
        <div className="panel-elevated rounded-2xl p-7 md:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Reveal>
                <span className="eyebrow">06 // DIRECT CHANNELS</span>
                <h2 className="mt-3 text-3xl font-bold leading-[1.08] tracking-tight text-white md:text-5xl">
                  Open for backend &amp; full-stack engineering roles.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
                  Available for full-time roles, engineering collaborations, or technical system
                  audits. Reach out directly via email or LinkedIn.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <a
                    href={socials.email}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-bright)] active:translate-y-px"
                  >
                    <Mail className="h-4 w-4" />
                    <span>Email Naufal</span>
                  </a>
                  <a
                    href={socials.cv}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--surface-1)] px-5 py-3 text-xs font-semibold text-white transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] active:translate-y-px"
                  >
                    <FileText className="h-4 w-4 text-[var(--accent-bright)]" />
                    <span>Download CV (EN)</span>
                  </a>
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-6">
              <Reveal delay={0.1}>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {channels.map((c) => (
                    <a
                      key={c.label}
                      href={c.href}
                      target={c.href.startsWith("mailto") ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      className="panel group flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <c.icon className="h-4 w-4 shrink-0 text-[var(--accent-bright)]" />
                        <div className="min-w-0">
                          <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                            {c.label}
                          </div>
                          <div className="truncate text-xs font-semibold text-white">
                            {c.value}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-bright)]" />
                    </a>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </div>

        <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-7 font-mono-tech text-[11px] text-[var(--ink-muted)] md:flex-row">
          <span>&copy; {new Date().getFullYear()} Naufal Ananta, S.Kom.</span>
          <span>Telkom University Purwokerto &middot; Indonesia</span>
          <span>Next.js &middot; Three.js &middot; TypeScript</span>
        </footer>
      </div>
    </section>
  );
}
