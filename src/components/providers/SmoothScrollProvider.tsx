"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import Lenis from "lenis";

export type SmoothScrollToOptions = {
  immediate?: boolean;
  offset?: number;
  duration?: number;
};

type SmoothScrollContextValue = {
  scrollTo: (target: number | string | HTMLElement, options?: SmoothScrollToOptions) => void;
  resize: () => void;
};

const SmoothScrollContext = createContext<SmoothScrollContextValue | null>(null);

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function nativeScrollTo(
  target: number | string | HTMLElement,
  options?: SmoothScrollToOptions
) {
  if (typeof window === "undefined") return;
  const immediate = Boolean(options?.immediate) || prefersReducedMotion();
  const offset = options?.offset ?? 0;

  if (typeof target === "number") {
    window.scrollTo({
      top: Math.max(0, target + offset),
      behavior: immediate ? "instant" : "smooth",
    });
    return;
  }

  const el =
    typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;

  const top = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({
    top: Math.max(0, top),
    behavior: immediate ? "instant" : "smooth",
  });
}

export function useSmoothScroll(): SmoothScrollContextValue {
  const ctx = useContext(SmoothScrollContext);
  return (
    ctx ?? {
      scrollTo: nativeScrollTo,
      resize: () => {},
    }
  );
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;

    const teardown = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };

    const start = () => {
      teardown();
      if (mq.matches) return;

      const lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      lenisRef.current = lenis;

      const tick = (time: number) => {
        if (lenisRef.current !== lenis) return;
        lenis.raf(time);
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    };

    start();

    const handleMotionChange = () => {
      start();
    };

    mq.addEventListener("change", handleMotionChange);

    return () => {
      mq.removeEventListener("change", handleMotionChange);
      teardown();
    };
  }, []);

  const scrollTo = useCallback(
    (target: number | string | HTMLElement, options?: SmoothScrollToOptions) => {
      const lenis = lenisRef.current;
      if (lenis && !prefersReducedMotion()) {
        const immediate = Boolean(options?.immediate);
        lenis.scrollTo(target, {
          offset: options?.offset ?? 0,
          immediate,
          duration: immediate ? undefined : options?.duration,
          force: immediate,
        });
        return;
      }
      nativeScrollTo(target, options);
    },
    []
  );

  const resize = useCallback(() => {
    lenisRef.current?.resize();
  }, []);

  const value = useMemo(() => ({ scrollTo, resize }), [scrollTo, resize]);

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
