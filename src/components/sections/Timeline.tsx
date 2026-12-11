"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { timeline } from "@/lib/data";
import { Reveal } from "@/components/ui/Reveal";

export function Timeline() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 75%", "end 65%"],
  });
  const lineHeight = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  return (
    <section
      id="journey"
      className="section-rule relative mx-auto max-w-6xl px-5 py-24 md:px-10 md:py-32"
    >
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <Reveal>
          <span className="eyebrow">04 // ENGINEERING TIMELINE</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-5xl">
            From fundamentals to production.
          </h2>
        </Reveal>

        <Reveal delay={0.08}>
          <p className="max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
            Four-year progression across Software Engineering coursework, production internship
            delivery, IEEE Xplore publication, and shipped multi-app systems.
          </p>
        </Reveal>
      </div>

      <div ref={ref} className="relative mt-14">
        {/* Track */}
        <div className="absolute left-3.5 top-0 h-full w-px bg-[var(--border-subtle)] md:left-1/2" />
        <motion.div
          style={{ height: lineHeight }}
          className="absolute left-3.5 top-0 w-px bg-[var(--accent)] md:left-1/2"
        />

        <div className="space-y-10 md:space-y-12">
          {timeline.map((item, i) => {
            const left = i % 2 === 0;
            return (
              <Reveal key={item.year} delay={i * 0.05}>
                <div
                  className={`relative flex items-start pl-10 md:w-1/2 md:pl-0 ${
                    left ? "md:pr-12" : "md:ml-auto md:pl-12"
                  }`}
                >
                  {/* Node */}
                  <div
                    className={`absolute top-5 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-2)] ${
                      left ? "left-0 md:-right-3.5 md:left-auto" : "left-0 md:-left-3.5"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-[var(--accent-bright)]" />
                  </div>

                  <div className="panel w-full rounded-2xl p-5 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] md:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tech text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-bright)]">
                        {item.year}
                      </span>
                      <span className="font-mono-tech rounded-md border border-[var(--border-subtle)] bg-white/[0.02] px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                        {item.role}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-lg font-bold tracking-tight text-white md:text-xl">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
