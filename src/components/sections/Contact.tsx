"use client";

import { Mail, ArrowUpRight, FileText, BookOpen } from "lucide-react";
import { Github, Linkedin, Instagram } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { socials } from "@/lib/data";

const channels = [
  { icon: Mail, label: "Email", value: "anantanaufal250@gmail.com", href: socials.email },
  { icon: Linkedin, label: "LinkedIn", value: "in/naufal-ananta04", href: socials.linkedin },
  { icon: Github, label: "GitHub", value: "@NaufalAnantaSE", href: socials.github },
  { icon: BookOpen, label: "IEEE Xplore", value: "Document #11804203", href: socials.ieee },
  { icon: FileText, label: "Resume (EN)", value: "CV_Naufal_Ananta.pdf", href: socials.cv },
  { icon: Instagram, label: "Instagram", value: "@naufal_ananta_", href: socials.instagram },
];

export function Contact() {
  return (
    <section
      id="contact"
      className="section-rule relative mx-auto max-w-5xl px-5 py-20 md:px-10 md:py-28"
    >
      <div className="grid items-start gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Reveal>
            <span className="eyebrow">Contact</span>
            <h2 className="mt-3 text-2xl font-semibold leading-[1.18] tracking-tight text-white md:text-4xl">
              Open for backend &amp; full-stack engineering roles.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
              Available for full-time software engineering positions, technical collaborations, and
              system architecture work. Reach out by email or LinkedIn.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={socials.email}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-[#0b0c0e] transition-colors hover:bg-zinc-200"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Send Email</span>
              </a>
              <a
                href={socials.cv}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                <span>Download CV (EN)</span>
              </a>
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-6">
          <Reveal delay={0.08}>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {channels.map((c) => (
                <a
                  key={c.label}
                  href={c.href}
                  target={c.href.startsWith("mailto") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 py-3.5 transition-colors hover:text-white"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <c.icon className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-colors group-hover:text-white" />
                    <span className="w-24 shrink-0 text-xs text-[var(--ink-muted)]">{c.label}</span>
                    <span className="truncate text-sm font-medium text-white">{c.value}</span>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                </a>
              ))}
            </div>
          </Reveal>
        </div>
      </div>

      <footer className="mt-16 flex flex-col items-start justify-between gap-3 border-t border-[var(--border-subtle)] pt-6 font-mono-tech text-[11px] text-[var(--ink-muted)] sm:flex-row sm:items-center">
        <span>&copy; {new Date().getFullYear()} Naufal Ananta, S.Kom.</span>
        <span>Purwokerto, Indonesia</span>
      </footer>
    </section>
  );
}
