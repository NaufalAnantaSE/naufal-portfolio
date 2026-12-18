"use client";

import { ReactNode, useRef, useSyncExternalStore } from "react";
import { motion, useInView } from "framer-motion";

const emptySubscribe = () => () => {};

type RevealProps = {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
};

export function Reveal({
  children,
  delay = 0,
  y = 12,
  className,
  once = true,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, amount: "some" });
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Keep opacity: 1 in SSR HTML so crawlers never see hidden blocks; animate gently after hydration.
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={false}
      animate={
        !hydrated || inView
          ? { opacity: 1, y: 0 }
          : { opacity: 0.92, y: Math.min(y, 8) }
      }
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
