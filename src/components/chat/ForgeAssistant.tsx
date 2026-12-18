"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  CornerDownLeft,
  Maximize2,
  Minimize2,
  RotateCcw,
  Square,
  Terminal,
  X,
} from "lucide-react";

import { getClientFingerprint as getClientDeviceFpHash } from "@/lib/security/client-fingerprint";

import { ForgeCitations, type ForgeCitation } from "./ForgeCitations";
import {
  BRAILLE_SPINNER,
  BUILTIN_COMMANDS,
  FORGE_ASCII_LOGO,
  FORGE_COMPACT_LOGO,
  FORGE_KATANA_CREST,
  HARNESS_BOOT_COMMAND,
  HARNESS_BOOT_STEPS,
  HARNESS_PRESETS,
  HARNESS_TOOLS,
  INDEXED_DOCS,
  buildHelpOutput,
  buildLsOutput,
  buildNeofetchOutput,
  buildWhoamiOutput,
} from "./forge-harness-data";

export interface ForgeAssistantProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ChatMetaEvent {
  retrievalMs: number;
  mode: "hybrid" | "bm25";
  provider: "gemini" | "dev-extractive";
  lang: "en" | "id";
}

interface ChatDoneEvent {
  finishReason: string;
  sanitized: boolean;
}

interface ChatErrorPayload {
  error?: string;
  code?: string;
  retryAfterSec?: number;
  banned?: boolean;
  blockedPreLlm?: boolean;
}

type MessageKind = "user" | "assistant" | "system";

interface TerminalMessage {
  id: string;
  kind: MessageKind;
  content: string;
  commandLabel?: string;
  localBuiltin?: boolean;
  langHint?: "en" | "id";
  startedAt?: number;
  finishedAt?: number;
  meta?: ChatMetaEvent;
  citations?: ForgeCitation[];
  isStreaming?: boolean;
  isError?: boolean;
  interrupted?: boolean;
}

type BootPhase =
  | "idle"
  | "typing_cmd"
  | "loading_steps"
  | "revealing_logo"
  | "revealing_panel"
  | "ready";

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      size?: "invisible" | "compact" | "normal";
      execution?: "render" | "execute";
      appearance?: "always" | "execute" | "interaction-only";
      callback?: (token: string) => void;
      "error-callback"?: () => void;
      "expired-callback"?: () => void;
    }
  ) => string;
  execute: (widgetId?: string) => void;
  reset: (widgetId?: string) => void;
  remove?: (widgetId?: string) => void;
}

type WindowWithTurnstile = Window & {
  turnstile?: TurnstileApi;
};

const MAX_INPUT_CHARS = 500;
const MAX_HISTORY_TURNS = 6;
const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function createMsgId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

function createSessionId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(16).slice(2, 8);
  return `forge_${y}${m}${d}_${rand}`;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, "0")}s`;
  }
  return `${secs}s`;
}

function detectClientLang(text: string): "en" | "id" {
  const lower = text.toLowerCase();
  const idMarkers = [
    "apa",
    "siapa",
    "bagaimana",
    "gimana",
    "jelaskan",
    "ceritakan",
    "proyek",
    "pengalaman",
    "magang",
    "pendidikan",
    "kuliah",
    "kontak",
    "tersedia",
    "arsitektur",
    "keahlian",
    "ringkasan",
    "kapan",
    "dimana",
    "apakah",
    "punya",
    "bahasa",
    "stacknya",
    "kerja",
  ];
  const tokens = new Set(lower.split(/[^a-z0-9]+/).filter(Boolean));
  let hits = 0;
  for (const marker of idMarkers) {
    if (tokens.has(marker)) hits += 1;
  }
  return hits >= 1 ? "id" : "en";
}

function cleanClientDisplayText(raw: string): string {
  return raw
    .replace(/\$([^$\n]{1,80})\$/g, (full, inner: string) => {
      if (!/\\[a-zA-Z%_]+/.test(inner)) return full;
      return inner
        .replace(/\\text\{([^}]*)\}/g, "$1")
        .replace(/\\(?:geq|ge)\b/g, ">=")
        .replace(/\\(?:leq|le)\b/g, "<=")
        .replace(/\\(?:approx|sim)\b/g, "~")
        .replace(/\\(?:times|cdot)\b/g, "x")
        .replace(/\\(?:rightarrow|to)\b/g, "->")
        .replace(/\\neq?\b/g, "!=")
        .replace(/\\%/g, "%")
        .trim();
    })
    .replace(/\s*\[(?:SRC:\s*)?DOC\s*\d+(?:\s*,\s*DOC\s*\d+)*\]/gi, "");
}

function renderInlineMarkdown(
  text: string,
  keyPrefix: string,
  allowBold = true
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = allowBold
    ? /(`[^`]+`|\*\*(?:(?!\*\*).)+\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\[SRC:[^\]]+\])/g
    : /(`[^`]+`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\[SRC:[^\]]+\])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    partIdx += 1;
    const key = `${keyPrefix}-${partIdx}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="border border-white/12 bg-[#111116] px-1 py-px text-[11.5px] font-normal text-[#facc15]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (allowBold && token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-[#f5f5f7]">
          {renderInlineMarkdown(token.slice(2, -2), `${key}-b`, false)}
        </strong>
      );
    } else if (match[2] && match[3]) {
      nodes.push(
        <a
          key={key}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#facc15] underline decoration-[#ea580c]/60 underline-offset-4 hover:text-[#fef08a]"
        >
          {match[2]}
        </a>
      );
    } else if (token.startsWith("[SRC:")) {
      nodes.push(
        <span key={key} className="text-[11px] text-[#ea580c]">
          {token}
        </span>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderTerminalContent(
  rawContent: string,
  messageId: string,
  isStreaming: boolean
): ReactNode {
  const content = cleanClientDisplayText(rawContent);
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];

  let i = 0;
  let blockIdx = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block (TUI hairline box)
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim() || "text";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith("```")) {
        i += 1;
      }
      blockIdx += 1;
      blocks.push(
        <div
          key={`${messageId}-code-${blockIdx}`}
          className="my-2 overflow-hidden border border-white/12 bg-[#09090d]"
        >
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0e0e13] px-2.5 py-1 text-[10px] tracking-[0.06em] text-[#71717a]">
            <span>┌─ {lang}</span>
            <span>READ-ONLY</span>
          </div>
          <pre className="overflow-x-auto px-3 py-2 text-[11.5px] leading-[1.55] text-[#e4e4e7]">
            <code>{codeLines.join("\n")}</code>
          </pre>
        </div>
      );
      continue;
    }

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const headingMatch = /^#{1,4}\s+(.+)$/.exec(line.trim());
    if (headingMatch) {
      blockIdx += 1;
      blocks.push(
        <div
          key={`${messageId}-h-${blockIdx}`}
          className="mt-2.5 mb-1 flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.02em] text-[#facc15]"
        >
          <span aria-hidden="true" className="text-[#ea580c]">
            ▸
          </span>
          <span>
            {renderInlineMarkdown(headingMatch[1], `${messageId}-h-${blockIdx}`)}
          </span>
        </div>
      );
      i += 1;
      continue;
    }

    if (/^\s*(?:[-*•]|\d+\.)\s+/.test(line)) {
      const items: Array<{ bullet: string; text: string }> = [];
      while (i < lines.length && /^\s*(?:[-*•]|\d+\.)\s+/.test(lines[i])) {
        const numMatch = /^\s*(\d+\.)\s+(.*)$/.exec(lines[i]);
        if (numMatch) {
          items.push({ bullet: numMatch[1], text: numMatch[2] });
        } else {
          items.push({
            bullet: "•",
            text: lines[i].replace(/^\s*[-*•]\s+/, ""),
          });
        }
        i += 1;
      }
      blockIdx += 1;
      const isLastBlock = i >= lines.length;
      blocks.push(
        <ul key={`${messageId}-ul-${blockIdx}`} className="my-1.5 space-y-1.5">
          {items.map((item, idx) => (
            <li
              key={`${messageId}-li-${blockIdx}-${idx}`}
              className="flex items-start gap-2"
            >
              <span
                aria-hidden="true"
                className="mt-px shrink-0 select-none text-[#ea580c]"
              >
                {item.bullet}
              </span>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                {renderInlineMarkdown(
                  item.text,
                  `${messageId}-li-${blockIdx}-${idx}`
                )}
                {isStreaming && isLastBlock && idx === items.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block animate-pulse text-[#facc15] motion-reduce:animate-none"
                  >
                    █
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^\s*(?:[-*•]|\d+\.)\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blockIdx += 1;
    const isLastBlock = i >= lines.length;
    blocks.push(
      <p
        key={`${messageId}-p-${blockIdx}`}
        className="my-1 whitespace-pre-wrap [overflow-wrap:anywhere]"
      >
        {renderInlineMarkdown(paraLines.join("\n"), `${messageId}-p-${blockIdx}`)}
        {isStreaming && isLastBlock && (
          <span
            aria-hidden="true"
            className="ml-0.5 inline-block animate-pulse text-[#facc15] motion-reduce:animate-none"
          >
            █
          </span>
        )}
      </p>
    );
  }

  if (blocks.length === 0 && isStreaming) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[#82828c]">
        <span>awaiting first token</span>
        <span
          aria-hidden="true"
          className="inline-block animate-pulse text-[#facc15] motion-reduce:animate-none"
        >
          █
        </span>
      </span>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
}

function buildAsciiProgressBar(completed: number, total: number): string {
  const width = 20;
  const ratio = total > 0 ? Math.min(1, Math.max(0, completed / total)) : 0;
  const filled = Math.round(ratio * width);
  return `${"█".repeat(filled)}${"░".repeat(width - filled)}`;
}

function loadTurnstileScriptOnce(): Promise<TurnstileApi | null> {
  if (typeof window === "undefined" || !TURNSTILE_SITE_KEY) {
    return Promise.resolve(null);
  }
  const win = window as WindowWithTurnstile;
  if (win.turnstile) {
    return Promise.resolve(win.turnstile);
  }

  return new Promise<TurnstileApi | null>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`
    );
    const finish = () =>
      resolve((window as WindowWithTurnstile).turnstile ?? null);

    if (existing) {
      existing.addEventListener("load", finish, { once: true });
      existing.addEventListener("error", () => resolve(null), { once: true });
      window.setTimeout(finish, 1800);
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = finish;
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

export function ForgeAssistant({ open, onOpenChange }: ForgeAssistantProps) {
  const [sessionId] = useState<string>(() => createSessionId());
  const [messages, setMessages] = useState<TerminalMessage[]>([]);
  const [input, setInput] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [spinnerTick, setSpinnerTick] = useState(0);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [latestMeta, setLatestMeta] = useState<ChatMetaEvent | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [isBanned, setIsBanned] = useState(false);
  const [guardNotice, setGuardNotice] = useState<string | null>(null);

  // Heavy Cold-Boot Harness State
  const [bootPhase, setBootPhase] = useState<BootPhase>("idle");
  const [typedCmdChars, setTypedCmdChars] = useState(0);
  const [completedBootSteps, setCompletedBootSteps] = useState(0);
  const [logoRowsVisible, setLogoRowsVisible] = useState(0);
  const [panelStage, setPanelStage] = useState<0 | 1 | 2>(0);
  const [showBootLog, setShowBootLog] = useState(true);
  const [bootNonce, setBootNonce] = useState(0);

  const hasBootedRef = useRef(false);
  const bootTimersRef = useRef<number[]>([]);
  const commandHistoryRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const draftBeforeHistoryRef = useRef<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fpRef = useRef<string | null>(null);

  // Smooth terminal typewriter/stream pacer refs
  const streamTargetRef = useRef<string>("");
  const streamDisplayedRef = useRef<string>("");
  const streamMsgIdRef = useRef<string | null>(null);
  const streamEndedRef = useRef<boolean>(false);
  const streamRafRef = useRef<number | null>(null);

  // Lazy Cloudflare Turnstile refs
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const turnstileTokenRef = useRef<string | null>(null);
  const turnstileResolverRef = useRef<((token: string | null) => void) | null>(
    null
  );

  const isBooting = bootPhase !== "ready";
  const isLocked = isBanned || cooldownSec > 0;

  const clearBootTimers = useCallback(() => {
    for (const id of bootTimersRef.current) {
      window.clearTimeout(id);
    }
    bootTimersRef.current = [];
  }, []);

  const stopStreamPacer = useCallback(() => {
    if (streamRafRef.current !== null) {
      window.cancelAnimationFrame(streamRafRef.current);
      streamRafRef.current = null;
    }
  }, []);

  const snapBootReady = useCallback(() => {
    clearBootTimers();
    hasBootedRef.current = true;
    setTypedCmdChars(HARNESS_BOOT_COMMAND.length);
    setCompletedBootSteps(HARNESS_BOOT_STEPS.length);
    setLogoRowsVisible(FORGE_ASCII_LOGO.length);
    setPanelStage(2);
    setBootPhase("ready");
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
  }, [clearBootTimers]);

  const startColdBoot = useCallback(() => {
    clearBootTimers();

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      snapBootReady();
      return;
    }

    hasBootedRef.current = true;
    setShowBootLog(true);
    setBootPhase("typing_cmd");
    setTypedCmdChars(0);
    setCompletedBootSteps(0);
    setLogoRowsVisible(0);
    setPanelStage(0);

    // Pre-warm non-WebGL device fingerprint during cold boot
    void getClientDeviceFpHash()
      .then((hash) => {
        fpRef.current = hash;
      })
      .catch(() => {});

    let cursorMs = 80;
    const totalCmdChars = HARNESS_BOOT_COMMAND.length;
    // Stage 0: Type shell invocation command chunked cleanly (3 chars per 24ms -> ~480ms)
    for (let len = 3; len <= totalCmdChars + 2; len += 3) {
      const clamped = Math.min(len, totalCmdChars);
      const t = window.setTimeout(() => {
        setTypedCmdChars(clamped);
      }, cursorMs);
      bootTimersRef.current.push(t);
      cursorMs += 24;
    }

    // Stage 1: Heavy subsystem boot steps (5 stages with real progress bar + spinners)
    cursorMs += 110;
    bootTimersRef.current.push(
      window.setTimeout(() => {
        setBootPhase("loading_steps");
      }, cursorMs)
    );

    for (let idx = 0; idx < HARNESS_BOOT_STEPS.length; idx += 1) {
      cursorMs += HARNESS_BOOT_STEPS[idx].durationMs;
      const doneCount = idx + 1;
      bootTimersRef.current.push(
        window.setTimeout(() => {
          setCompletedBootSteps(doneCount);
        }, cursorMs)
      );
    }

    // Stage 2: Sweep ASCII Logo in line-by-line
    cursorMs += 120;
    bootTimersRef.current.push(
      window.setTimeout(() => {
        setBootPhase("revealing_logo");
      }, cursorMs)
    );

    for (let row = 1; row <= FORGE_ASCII_LOGO.length; row += 1) {
      const visible = row;
      bootTimersRef.current.push(
        window.setTimeout(() => {
          setLogoRowsVisible(visible);
        }, cursorMs)
      );
      cursorMs += 58;
    }

    // Stage 3: Materialize Hermes-style 2-column Welcome Panel (Crest -> Tools & Docs -> Ready)
    cursorMs += 80;
    bootTimersRef.current.push(
      window.setTimeout(() => {
        setBootPhase("revealing_panel");
        setPanelStage(1);
      }, cursorMs)
    );

    cursorMs += 210;
    bootTimersRef.current.push(
      window.setTimeout(() => {
        setPanelStage(2);
        setBootPhase("ready");
        window.setTimeout(() => {
          inputRef.current?.focus();
        }, 40);
      }, cursorMs)
    );
  }, [clearBootTimers, snapBootReady]);

  // Trigger cold boot on first open or explicit `reboot`
  useEffect(() => {
    if (!open) return;
    if (!hasBootedRef.current || bootNonce > 0) {
      const kickoff = window.setTimeout(() => {
        startColdBoot();
      }, 16);
      return () => {
        window.clearTimeout(kickoff);
        clearBootTimers();
      };
    }
    const focusId = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(focusId);
  }, [open, bootNonce, startColdBoot, clearBootTimers]);

  // Braille spinner + live elapsed clock while booting or streaming
  useEffect(() => {
    if (!open || (!isStreaming && !isBooting)) return;
    const id = window.setInterval(() => {
      setSpinnerTick((t) => (t + 1) % BRAILLE_SPINNER.length);
      setNowTick(Date.now());
    }, 85);
    return () => window.clearInterval(id);
  }, [open, isStreaming, isBooting]);

  // Cooldown timer countdown
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((prev) => {
        if (prev <= 1) {
          setGuardNotice(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  // Lazy non-WebGL fingerprint + invisible Turnstile setup when open
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    if (!fpRef.current) {
      void getClientDeviceFpHash()
        .then((hash) => {
          if (!cancelled) fpRef.current = hash;
        })
        .catch(() => {});
    }

    if (TURNSTILE_SITE_KEY) {
      void loadTurnstileScriptOnce().then((api) => {
        if (cancelled || !api || !turnstileContainerRef.current) return;
        if (turnstileWidgetIdRef.current) return;
        try {
          const widgetId = api.render(turnstileContainerRef.current, {
            sitekey: TURNSTILE_SITE_KEY,
            size: "invisible",
            execution: "execute",
            appearance: "execute",
            callback: (token: string) => {
              turnstileTokenRef.current = token;
              const resolver = turnstileResolverRef.current;
              turnstileResolverRef.current = null;
              resolver?.(token);
            },
            "error-callback": () => {
              turnstileTokenRef.current = null;
              const resolver = turnstileResolverRef.current;
              turnstileResolverRef.current = null;
              resolver?.(null);
            },
            "expired-callback": () => {
              turnstileTokenRef.current = null;
            },
          });
          turnstileWidgetIdRef.current = widgetId;
        } catch {
          // Graceful fallback if Turnstile is blocked
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [open]);

  // Abort stream + timers on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      clearBootTimers();
      stopStreamPacer();
    };
  }, [clearBootTimers, stopStreamPacer]);

  // Auto-scroll scrollback as boot progresses or tokens stream
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [
    messages,
    bootPhase,
    completedBootSteps,
    logoRowsVisible,
    panelStage,
    isStreaming,
  ]);

  const abortActiveStream = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    stopStreamPacer();

    const activeId = streamMsgIdRef.current;
    if (activeId) {
      const partial = streamDisplayedRef.current;
      streamMsgIdRef.current = null;
      streamEndedRef.current = true;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === activeId
            ? {
                ...m,
                content: partial
                  ? `${partial}\n\n^C stream interrupted`
                  : "^C stream interrupted",
                isStreaming: false,
                interrupted: true,
                finishedAt: Date.now(),
              }
            : m
        )
      );
    }
    setIsStreaming(false);
  }, [stopStreamPacer]);

  // Capture-phase keyboard handling: Escape (prioritized over 3D), Ctrl+L, Ctrl+C, Boot Skip
  useEffect(() => {
    if (!open) return;

    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        abortActiveStream();
        onOpenChange(false);
        return;
      }

      if (isBooting && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        snapBootReady();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "l") {
        event.preventDefault();
        setMessages([]);
        setGuardNotice(null);
        return;
      }

      if (event.ctrlKey && event.key.toLowerCase() === "c" && isStreaming) {
        event.preventDefault();
        abortActiveStream();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown, {
        capture: true,
      });
    };
  }, [open, isBooting, isStreaming, abortActiveStream, onOpenChange, snapBootReady]);

  const requestTurnstileToken = useCallback(async (): Promise<string | null> => {
    if (!TURNSTILE_SITE_KEY) return null;
    if (turnstileTokenRef.current) {
      const existing = turnstileTokenRef.current;
      turnstileTokenRef.current = null;
      return existing;
    }
    const win = window as WindowWithTurnstile;
    if (!win.turnstile || !turnstileWidgetIdRef.current) {
      return null;
    }

    return new Promise<string | null>((resolve) => {
      const timeoutId = window.setTimeout(() => {
        if (turnstileResolverRef.current) {
          turnstileResolverRef.current = null;
          resolve(null);
        }
      }, 3500);

      turnstileResolverRef.current = (token) => {
        window.clearTimeout(timeoutId);
        resolve(token);
      };

      try {
        win.turnstile?.reset(turnstileWidgetIdRef.current ?? undefined);
        win.turnstile?.execute(turnstileWidgetIdRef.current ?? undefined);
      } catch {
        window.clearTimeout(timeoutId);
        turnstileResolverRef.current = null;
        resolve(null);
      }
    });
  }, []);

  const ensureStreamPacerRunning = useCallback(
    (assistantId: string) => {
      if (streamRafRef.current !== null) return;

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const tick = () => {
        if (streamMsgIdRef.current !== assistantId) {
          streamRafRef.current = null;
          return;
        }

        const target = streamTargetRef.current;
        const current = streamDisplayedRef.current;

        if (current.length < target.length) {
          const backlog = target.length - current.length;
          // Adaptive crisp PTY cadence: smooth streaming without lagging long answers
          const step = reducedMotion
            ? backlog
            : backlog > 180
              ? 18
              : backlog > 80
                ? 11
                : 7;
          const next = target.slice(0, current.length + step);
          streamDisplayedRef.current = next;
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: next } : m))
          );
          streamRafRef.current = window.requestAnimationFrame(tick);
          return;
        }

        if (!streamEndedRef.current) {
          streamRafRef.current = window.requestAnimationFrame(tick);
          return;
        }

        // Stream completely drained
        streamRafRef.current = null;
        streamMsgIdRef.current = null;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: target,
                  isStreaming: false,
                  finishedAt: Date.now(),
                }
              : m
          )
        );
        setIsStreaming(false);
        window.setTimeout(() => {
          inputRef.current?.focus();
        }, 30);
      };

      streamRafRef.current = window.requestAnimationFrame(tick);
    },
    []
  );

  const pushSystemTurn = useCallback((cmdText: string, outputText: string) => {
    const userMsg: TerminalMessage = {
      id: createMsgId("usr"),
      kind: "user",
      content: cmdText,
      commandLabel: cmdText,
      localBuiltin: true,
    };
    const sysMsg: TerminalMessage = {
      id: createMsgId("sys"),
      kind: "system",
      content: outputText,
      localBuiltin: true,
    };
    setMessages((prev) => [...prev, userMsg, sysMsg]);
  }, []);

  const buildStatusOutput = useCallback(() => {
    const fpPreview = fpRef.current
      ? `sha256:${fpRef.current.slice(0, 12)}...`
      : "pending";
    const metaLine = latestMeta
      ? `${latestMeta.mode} · ${latestMeta.retrievalMs.toFixed(2)}ms · provider=${latestMeta.provider}`
      : "standby (no query executed yet)";
    return [
      "FORGE AGENT HARNESS — LIVE TELEMETRY",
      `  session_id : ${sessionId}`,
      "  wasm_core  : src/lib/rag/rag_core.wasm (167.8 KB · wasm32-unknown-unknown)",
      "  index_bin  : src/lib/rag/knowledge.bin (140.4 KB · 8 docs · 22x768d Int8 + 2,217 BM25)",
      `  retrieval  : ${metaLine}`,
      `  device_fp  : ${fpPreview} (0 WebGL calls)`,
      `  firewall   : ${isBanned ? "BANNED (24h)" : cooldownSec > 0 ? `COOLDOWN (${formatCountdown(cooldownSec)})` : "ARMED · 5-layer guard active"}`,
      "  privacy    : PUBLIC_ONLY · 0 private repos · 0 secrets",
    ].join("\n");
  }, [sessionId, latestMeta, isBanned, cooldownSec]);

  const sendQuery = useCallback(
    async (rawText: string, displayLabel?: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isStreaming || isBooting) return;

      const labelToRecord = (displayLabel ?? trimmed).trim();
      if (
        labelToRecord &&
        commandHistoryRef.current[commandHistoryRef.current.length - 1] !==
          labelToRecord
      ) {
        commandHistoryRef.current = [
          ...commandHistoryRef.current.slice(-29),
          labelToRecord,
        ];
      }
      historyIndexRef.current = -1;
      draftBeforeHistoryRef.current = "";
      setInput("");

      const lower = trimmed.toLowerCase();

      // Local zero-token harness builtins
      if (lower === "clear" || lower === "/clear" || lower === "cls") {
        setMessages([]);
        setGuardNotice(null);
        return;
      }

      if (lower === "exit" || lower === "quit" || lower === "/exit") {
        onOpenChange(false);
        return;
      }

      if (lower === "reboot" || lower === "/reboot") {
        setMessages([]);
        setGuardNotice(null);
        setBootNonce((n) => n + 1);
        return;
      }

      if (lower === "help" || lower === "/help" || lower === "?") {
        pushSystemTurn(labelToRecord, buildHelpOutput());
        return;
      }

      if (lower === "ls" || lower === "ls -la" || lower === "ls -l") {
        pushSystemTurn(labelToRecord, buildLsOutput());
        return;
      }

      if (lower === "whoami") {
        pushSystemTurn(labelToRecord, buildWhoamiOutput());
        return;
      }

      if (lower === "neofetch" || lower === "fastfetch") {
        pushSystemTurn(labelToRecord, buildNeofetchOutput(sessionId));
        return;
      }

      if (lower === "status" || lower === "/status") {
        pushSystemTurn(labelToRecord, buildStatusOutput());
        return;
      }

      // `cat <doc>` maps to focused RAG inspection of that exact doc
      let queryPayload = trimmed;
      let effectiveLabel = displayLabel ?? trimmed;

      if (lower.startsWith("cat ")) {
        const arg = trimmed.slice(4).trim().toLowerCase();
        const matchedDoc = INDEXED_DOCS.find(
          (doc) =>
            doc.file.toLowerCase() === arg ||
            doc.slug.toLowerCase() === arg ||
            doc.file.toLowerCase().startsWith(arg)
        );
        if (!matchedDoc) {
          pushSystemTurn(
            labelToRecord,
            `cat: ${arg || "(empty)"}: No such indexed document.\nRun \`ls\` to see the 8 verified public docs (01..08).`
          );
          return;
        }
        queryPayload = matchedDoc.queryPrompt;
        effectiveLabel = `cat ${matchedDoc.file}`;
      } else {
        const matchedPreset = HARNESS_PRESETS.find(
          (p) => p.cmd.toLowerCase() === lower
        );
        if (matchedPreset) {
          queryPayload = matchedPreset.prompt;
          effectiveLabel = matchedPreset.cmd;
        }
      }

      if (isLocked) return;

      const boundedQuery = queryPayload.slice(0, MAX_INPUT_CHARS);
      const lang = detectClientLang(boundedQuery);
      const now = Date.now();

      const historyPayload = messages
        .filter(
          (m) =>
            (m.kind === "user" || m.kind === "assistant") &&
            !m.localBuiltin &&
            !m.isError &&
            !m.isStreaming &&
            m.content.trim().length > 0
        )
        .slice(-MAX_HISTORY_TURNS)
        .map((m) => ({
          role: m.kind === "user" ? ("user" as const) : ("assistant" as const),
          content: m.content.slice(0, 600),
        }));

      const userId = createMsgId("usr");
      const assistantId = createMsgId("ast");

      setGuardNotice(null);
      setIsStreaming(true);
      setNowTick(now);

      streamTargetRef.current = "";
      streamDisplayedRef.current = "";
      streamMsgIdRef.current = assistantId;
      streamEndedRef.current = false;

      setMessages((prev) => [
        ...prev,
        {
          id: userId,
          kind: "user",
          content: boundedQuery,
          commandLabel: effectiveLabel,
        },
        {
          id: assistantId,
          kind: "assistant",
          content: "",
          langHint: lang,
          startedAt: now,
          isStreaming: true,
        },
      ]);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const deviceFpHash = fpRef.current ?? (await getClientDeviceFpHash());
        fpRef.current = deviceFpHash;
        const turnstileToken = await requestTurnstileToken();

        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          credentials: "same-origin",
          signal: controller.signal,
          body: JSON.stringify({
            message: boundedQuery,
            history: historyPayload,
            deviceFpHash,
            ...(turnstileToken ? { turnstileToken } : {}),
            website: honeypot,
            lang,
          }),
        });

        if (!response.ok) {
          let errPayload: ChatErrorPayload = {};
          try {
            errPayload = (await response.json()) as ChatErrorPayload;
          } catch {
            // Non-JSON error body
          }

          const retryHeader = Number(response.headers.get("Retry-After") ?? 0);
          const retrySec = Math.max(
            0,
            Math.floor(errPayload.retryAfterSec ?? retryHeader)
          );

          if (response.status === 403 && errPayload.banned) {
            setIsBanned(true);
            setCooldownSec(retrySec > 0 ? retrySec : 86400);
            setGuardNotice(
              errPayload.error ??
                "Access temporarily suspended for 24 hours due to automated abuse detection."
            );
          } else if (response.status === 429) {
            const waitSec = retrySec > 0 ? retrySec : 60;
            setCooldownSec(waitSec);
            setGuardNotice(
              errPayload.error ??
                `Rate limit active. Retry in ${formatCountdown(waitSec)}.`
            );
          } else if (response.status === 503) {
            setGuardNotice(
              errPayload.error ??
                "Forge Agent is temporarily paused by the site owner."
            );
          }

          const friendlyError =
            errPayload.error ??
            (response.status === 429
              ? "Rate limit reached for this device. Please wait for the cooldown timer."
              : response.status === 403
                ? "Request blocked by Forge security firewall."
                : response.status === 503
                  ? "Forge Agent is currently offline for maintenance."
                  : `Request failed (HTTP ${response.status}).`);

          stopStreamPacer();
          streamMsgIdRef.current = null;
          streamEndedRef.current = true;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: friendlyError,
                    isStreaming: false,
                    isError: true,
                    finishedAt: Date.now(),
                  }
                : m
            )
          );
          setIsStreaming(false);
          return;
        }

        if (!response.body) {
          throw new Error("EMPTY_STREAM_BODY");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let currentEvent = "message";

        const processLine = (rawLine: string) => {
          const line = rawLine.replace(/\r$/, "");
          if (line === "") {
            currentEvent = "message";
            return;
          }
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
            return;
          }
          if (!line.startsWith("data:")) return;

          const dataStr = line.slice(5).trim();
          if (!dataStr) return;

          let parsed: unknown;
          try {
            parsed = JSON.parse(dataStr);
          } catch {
            return;
          }

          if (currentEvent === "meta") {
            const meta = parsed as ChatMetaEvent;
            setLatestMeta(meta);
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, meta } : m))
            );
          } else if (currentEvent === "citations") {
            const rawCitations = Array.isArray(parsed)
              ? parsed
              : Array.isArray((parsed as { citations?: unknown }).citations)
                ? (parsed as { citations: unknown[] }).citations
                : [];
            const citations = rawCitations as ForgeCitation[];
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, citations } : m))
            );
          } else if (currentEvent === "delta") {
            const deltaText =
              typeof (parsed as { text?: unknown }).text === "string"
                ? (parsed as { text: string }).text
                : "";
            if (deltaText) {
              streamTargetRef.current += deltaText;
              ensureStreamPacerRunning(assistantId);
            }
          } else if (currentEvent === "error") {
            const errMsg =
              typeof (parsed as { message?: unknown }).message === "string"
                ? (parsed as { message: string }).message
                : "Stream interrupted by upstream provider.";
            stopStreamPacer();
            streamMsgIdRef.current = null;
            streamEndedRef.current = true;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: streamDisplayedRef.current
                        ? `${streamDisplayedRef.current}\n\n[${errMsg}]`
                        : errMsg,
                      isStreaming: false,
                      isError: !streamDisplayedRef.current,
                      finishedAt: Date.now(),
                    }
                  : m
              )
            );
            setIsStreaming(false);
          } else if (currentEvent === "done") {
            const _done = parsed as ChatDoneEvent;
            void _done;
            streamEndedRef.current = true;
            if (streamTargetRef.current.length === 0) {
              stopStreamPacer();
              streamMsgIdRef.current = null;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content:
                          "No matching curated portfolio output returned.",
                        isStreaming: false,
                        finishedAt: Date.now(),
                      }
                    : m
                )
              );
              setIsStreaming(false);
            } else {
              ensureStreamPacerRunning(assistantId);
            }
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            processLine(line);
          }
        }

        if (buffer.trim()) {
          processLine(buffer);
        }

        streamEndedRef.current = true;
        if (streamMsgIdRef.current === assistantId) {
          if (streamTargetRef.current.length === 0) {
            stopStreamPacer();
            streamMsgIdRef.current = null;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: "No matching curated portfolio output returned.",
                      isStreaming: false,
                      finishedAt: Date.now(),
                    }
                  : m
              )
            );
            setIsStreaming(false);
          } else {
            ensureStreamPacerRunning(assistantId);
          }
        }
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") {
          return;
        }
        stopStreamPacer();
        streamMsgIdRef.current = null;
        streamEndedRef.current = true;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content:
                    "Network error while reaching /api/chat. Check your connection and retry.",
                  isStreaming: false,
                  isError: true,
                  finishedAt: Date.now(),
                }
              : m
          )
        );
        setIsStreaming(false);
      } finally {
        abortControllerRef.current = null;
      }
    },
    [
      isStreaming,
      isBooting,
      isLocked,
      messages,
      honeypot,
      sessionId,
      onOpenChange,
      pushSystemTurn,
      buildStatusOutput,
      requestTurnstileToken,
      ensureStreamPacerRunning,
      stopStreamPacer,
    ]
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendQuery(input);
  };

  const tabGhostSuffix = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed || trimmed.includes(" ")) return "";
    const lower = trimmed.toLowerCase();
    const match = BUILTIN_COMMANDS.find(
      (cmd) => cmd.startsWith(lower) && cmd !== lower
    );
    return match ? match.slice(trimmed.length) : "";
  }, [input]);

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Tab") {
      const trimmed = input.trim();
      if (trimmed) {
        const lower = trimmed.toLowerCase();
        const match = BUILTIN_COMMANDS.find(
          (cmd) => cmd.startsWith(lower) && cmd !== lower
        );
        if (match) {
          event.preventDefault();
          setInput(match);
        }
      }
      return;
    }

    if (event.key === "ArrowUp") {
      const hist = commandHistoryRef.current;
      if (hist.length === 0) return;
      event.preventDefault();
      if (historyIndexRef.current === -1) {
        draftBeforeHistoryRef.current = input;
        historyIndexRef.current = hist.length - 1;
      } else if (historyIndexRef.current > 0) {
        historyIndexRef.current -= 1;
      }
      setInput(hist[historyIndexRef.current] ?? "");
      return;
    }

    if (event.key === "ArrowDown") {
      const hist = commandHistoryRef.current;
      if (historyIndexRef.current === -1) return;
      event.preventDefault();
      if (historyIndexRef.current < hist.length - 1) {
        historyIndexRef.current += 1;
        setInput(hist[historyIndexRef.current] ?? "");
      } else {
        historyIndexRef.current = -1;
        setInput(draftBeforeHistoryRef.current);
      }
    }
  };

  const spinnerGlyph = BRAILLE_SPINNER[spinnerTick];

  const statusModeBadge = useMemo(() => {
    if (isBooting) return { label: "BOOTING", cls: "bg-[#facc15] text-[#050506]" };
    if (isBanned) return { label: "BANNED", cls: "bg-[#c2410c] text-[#f5f5f7]" };
    if (cooldownSec > 0)
      return { label: "COOLDOWN", cls: "bg-[#c2410c] text-[#f5f5f7]" };
    if (isStreaming)
      return { label: "AGENT", cls: "bg-[#facc15] text-[#050506]" };
    return { label: "READY", cls: "bg-[#ea580c] text-[#050506]" };
  }, [isBooting, isBanned, cooldownSec, isStreaming]);

  const telemetrySummary = useMemo(() => {
    if (isBooting) {
      return `init ${completedBootSteps}/${HARNESS_BOOT_STEPS.length} subsystems`;
    }
    if (!latestMeta) {
      return "wasm32 · 167.8KB · 8 docs";
    }
    return `rag_core.wasm · ${latestMeta.retrievalMs.toFixed(2)}ms · ${latestMeta.mode}`;
  }, [isBooting, completedBootSteps, latestMeta]);

  const docsByGroup = useMemo(() => {
    return {
      profile: INDEXED_DOCS.filter((d) => d.group === "profile"),
      systems: INDEXED_DOCS.filter((d) => d.group === "systems"),
      engineering: INDEXED_DOCS.filter((d) => d.group === "engineering"),
    };
  }, []);

  if (!open) return null;

  return (
    <div
      data-lenis-prevent
      className={`fixed inset-0 z-[90] flex items-center justify-center ${
        isFullscreen ? "p-0" : "p-0 sm:p-4 md:p-6"
      }`}
    >
      {/* Dimmed Terminal Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => {
          abortActiveStream();
          onOpenChange(false);
        }}
        className="absolute inset-0 bg-[#020203]/82 backdrop-blur-[3px]"
      />

      {/* Centered Hermes / AGY / Claude-Code Agentic Harness Terminal Window */}
      <section
        id="forge-terminal-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Forge Agent Terminal Harness"
        data-lenis-prevent
        className={`relative flex flex-col overflow-hidden bg-[#050506] font-mono-tech text-[#e4e4e7] shadow-[0_28px_90px_rgba(0,0,0,0.92)] overscroll-contain transition-[width,height] duration-200 ${
          isFullscreen
            ? "h-[100dvh] w-screen border-0"
            : "h-[100dvh] w-full sm:h-[min(88vh,820px)] sm:w-[min(1020px,95vw)] sm:border sm:border-[#c2410c]/55"
        }`}
      >
        {/* Subtle CRT phosphor scanlines (<= 2% opacity, zero neon glow) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-[0.02]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 3px)",
          }}
        />

        {/* Hidden Honeypot Trap */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -left-[9999px] top-0 h-0 w-0 overflow-hidden opacity-0"
        >
          <label htmlFor="forge-website-trap">Website</label>
          <input
            id="forge-website-trap"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {/* Invisible Cloudflare Turnstile Container */}
        <div
          ref={turnstileContainerRef}
          aria-hidden="true"
          className="hidden"
        />

        {/* ── 1. LINUX PTY WINDOW CHROME ────────────────────────────────── */}
        <header className="relative z-20 flex h-9 shrink-0 items-center justify-between border-b border-white/12 bg-[#0a0a0e] px-3 select-none">
          <div className="flex min-w-0 items-center gap-2.5">
            <span aria-hidden="true" className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#c2410c]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#facc15]/85" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#7e22ce]/85" />
            </span>
            <Terminal
              aria-hidden="true"
              className="hidden h-3.5 w-3.5 shrink-0 text-[#ea580c] sm:block"
            />
            <span className="truncate text-[11.5px] tracking-[0.02em] text-[#d4d4d8]">
              <span className="font-semibold text-[#f5f5f7]">forge-agent</span>
              <span className="text-[#52525b]"> — </span>
              <span className="text-[#a855f7]">~/naufal-ananta/portfolio</span>
              <span className="hidden text-[#52525b] md:inline">
                {" "}
                — rust-wasm · tty0
              </span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {isBooting ? (
              <button
                type="button"
                onClick={snapBootReady}
                className="border border-[#facc15]/40 bg-[#facc15]/10 px-2 py-0.5 text-[10.5px] text-[#facc15] transition-colors hover:bg-[#facc15]/20"
              >
                skip boot ↵
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setGuardNotice(null);
                    setBootNonce((n) => n + 1);
                  }}
                  disabled={isStreaming}
                  title="Replay cold-boot initialization (reboot)"
                  className="hidden items-center gap-1 px-1.5 py-0.5 text-[11px] text-[#71717a] transition-colors hover:bg-white/[0.05] hover:text-[#facc15] disabled:opacity-40 sm:inline-flex"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>reboot</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  title={isFullscreen ? "Restore window" : "Fullscreen terminal"}
                  className="hidden items-center gap-1 px-1.5 py-0.5 text-[11px] text-[#71717a] transition-colors hover:bg-white/[0.05] hover:text-[#f5f5f7] sm:inline-flex"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{isFullscreen ? "win" : "full"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setGuardNotice(null);
                  }}
                  title="Clear scrollback (Ctrl+L)"
                  className="px-1.5 py-0.5 text-[11px] text-[#71717a] transition-colors hover:bg-white/[0.05] hover:text-[#f5f5f7]"
                >
                  clear
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                abortActiveStream();
                onOpenChange(false);
              }}
              aria-label="Close Forge Agent terminal"
              className="inline-flex items-center gap-1 border border-white/12 bg-white/[0.03] px-2 py-0.5 text-[11px] text-[#a1a1aa] transition-colors hover:border-[#ea580c] hover:text-[#f5f5f7]"
            >
              <span>esc</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* ── 2. CONTINUOUS HARNESS PTY SCROLLBACK ──────────────────────── */}
        <div
          ref={scrollRef}
          data-lenis-prevent
          onClick={() => {
            const sel = window.getSelection();
            if (!sel || sel.isCollapsed) {
              inputRef.current?.focus();
            }
          }}
          className="relative z-20 flex-1 overflow-y-auto overscroll-contain px-3.5 py-3.5 text-[12px] leading-[1.6] sm:px-5 sm:py-4"
        >
          {/* STAGE 0 & 1: SHELL INVOCATION + HEAVY SUBSYSTEM BOOT TRACE */}
          <div className="mb-3.5 space-y-1">
            {/* Shell command being typed */}
            <div className="flex flex-wrap items-center gap-x-1.5 text-[12px]">
              <span className="shrink-0 select-none">
                <span className="text-[#ea580c]">naufal@forge</span>
                <span className="text-[#52525b]">:</span>
                <span className="text-[#a855f7]">~/portfolio</span>
                <span className="text-[#facc15]">$</span>
              </span>
              <span className="text-[#f5f5f7] [overflow-wrap:anywhere]">
                {HARNESS_BOOT_COMMAND.slice(0, typedCmdChars)}
                {bootPhase === "typing_cmd" && (
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block bg-[#facc15] text-[#050506]"
                  >
                    &nbsp;
                  </span>
                )}
              </span>
            </div>

            {/* Subsystem initialization trace */}
            {bootPhase !== "idle" && bootPhase !== "typing_cmd" && (
              <div className="mt-1.5 border-l border-[#c2410c]/45 pl-3">
                {!isBooting && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowBootLog((v) => !v);
                    }}
                    className="mb-1 inline-flex items-center gap-1.5 text-[10.5px] text-[#71717a] transition-colors hover:text-[#facc15]"
                  >
                    <span className="text-[#ea580c]">
                      {showBootLog ? "▾" : "▸"}
                    </span>
                    <span>
                      runtime boot trace [5/5 subsystems ok · 0.74s · rust-wasm]
                    </span>
                  </button>
                )}

                {(isBooting || showBootLog) && (
                  <div className="space-y-0.5 text-[11px] leading-[1.5]">
                    {HARNESS_BOOT_STEPS.map((step, idx) => {
                      const isDone = idx < completedBootSteps;
                      const isActive =
                        bootPhase === "loading_steps" &&
                        idx === completedBootSteps;
                      if (!isDone && !isActive) return null;

                      return (
                        <div
                          key={step.id}
                          className="flex items-start gap-2 [overflow-wrap:anywhere]"
                        >
                          <span className="shrink-0 text-[#52525b]">
                            [{step.timestamp}]
                          </span>
                          {isDone ? (
                            <span className="shrink-0 font-semibold text-[#facc15]">
                              [ OK ]
                            </span>
                          ) : (
                            <span className="shrink-0 text-[#ea580c]">
                              [ {spinnerGlyph} ]
                            </span>
                          )}
                          <span className="w-[104px] shrink-0 text-[#a1a1aa]">
                            {step.module}
                          </span>
                          <span
                            className={
                              isDone ? "text-[#a1a1aa]" : "text-[#e4e4e7]"
                            }
                          >
                            {isDone ? step.doneText : step.pendingText}
                          </span>
                        </div>
                      );
                    })}

                    {/* Live ASCII progress bar during subsystem boot */}
                    {bootPhase === "loading_steps" && (
                      <div className="pt-1.5 text-[11px] text-[#ea580c]">
                        <span>
                          [{buildAsciiProgressBar(completedBootSteps, HARNESS_BOOT_STEPS.length)}]
                        </span>
                        <span className="ml-2 text-[#facc15]">
                          {Math.round(
                            (completedBootSteps / HARNESS_BOOT_STEPS.length) *
                              100
                          )}
                          %
                        </span>
                        <span className="ml-2 text-[#71717a]">
                          hydrating agent runtime...
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* STAGE 2: SWEEPING HERMES-STYLE BLOCK ASCII LOGO */}
          {logoRowsVisible > 0 && (
            <div
              aria-label="FORGE AGENT banner"
              className="my-3 overflow-x-auto select-none"
            >
              {/* Wide Desktop Block Logo */}
              <pre className="hidden text-[9.5px] leading-[1.12] tracking-[-0.02em] sm:block md:text-[10.5px]">
                {FORGE_ASCII_LOGO.slice(0, logoRowsVisible).map((row, idx) => (
                  <div key={idx} style={{ color: row.color }}>
                    {row.text}
                  </div>
                ))}
              </pre>
              {/* Compact Mobile Block Logo */}
              <pre className="block text-[10px] leading-[1.2] sm:hidden">
                {FORGE_COMPACT_LOGO.slice(
                  0,
                  Math.min(logoRowsVisible, FORGE_COMPACT_LOGO.length)
                ).map((row, idx) => (
                  <div key={idx} style={{ color: row.color }}>
                    {row.text}
                  </div>
                ))}
              </pre>
            </div>
          )}

          {/* STAGE 3: HERMES-STYLE 2-COLUMN BOXED WELCOME PANEL */}
          {panelStage >= 1 && (
            <section
              aria-label="Forge Agent Harness Overview"
              className="relative my-3 border border-[#c2410c]/75 bg-[#07070a] px-3.5 pt-4 pb-3.5 sm:px-5"
            >
              {/* Rich Panel Centered Border Title */}
              <div className="absolute -top-2.5 left-3 bg-[#050506] px-2 text-[11px] font-semibold tracking-[0.02em] text-[#facc15] sm:left-1/2 sm:-translate-x-1/2">
                <span className="whitespace-nowrap">
                  Forge Agent v1.0.4{" "}
                  <span className="hidden text-[#71717a] sm:inline">
                    (2026-12-18) · rust-wasm · hybrid
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-[248px_1fr] md:gap-6">
                {/* LEFT COLUMN: Winged Katana Braille Crest + Model/Session */}
                <div className="flex flex-col items-center justify-between border-b border-white/10 pb-3 text-center md:border-r md:border-b-0 md:pr-5 md:pb-0">
                  <pre
                    aria-hidden="true"
                    className="my-1 text-[10px] leading-[1.06] select-none sm:text-[10.5px]"
                  >
                    {FORGE_KATANA_CREST.map((row, idx) => (
                      <div key={idx} style={{ color: row.color }}>
                        {row.text}
                      </div>
                    ))}
                  </pre>

                  <div className="mt-2.5 space-y-0.5 text-[11px] leading-[1.45]">
                    <div className="font-medium text-[#facc15]">
                      gemini-3.5-flash-lite
                    </div>
                    <div className="text-[#a1a1aa]">
                      768d int8 · Twilight Forge
                    </div>
                    <div className="text-[#71717a]">
                      ~/naufal-ananta/portfolio
                    </div>
                    <div className="text-[10.5px] text-[#71717a]">
                      Session:{" "}
                      <span className="text-[#a1a1aa]">{sessionId}</span>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Available Tools + Indexed Knowledge + Runtime */}
                <div
                  className={`space-y-3 text-[11.5px] leading-[1.55] transition-opacity duration-200 ${
                    panelStage >= 2 ? "opacity-100" : "opacity-35"
                  }`}
                >
                  {/* Available Tools */}
                  <div>
                    <div className="mb-1 font-semibold text-[#facc15]">
                      Available Tools
                    </div>
                    <div className="space-y-0.5">
                      {HARNESS_TOOLS.map((group) => (
                        <div
                          key={group.category}
                          className="[overflow-wrap:anywhere]"
                        >
                          <span className="text-[#c2410c]">
                            {group.category}:
                          </span>{" "}
                          <span className="text-[#e4e4e7]">
                            {group.tools.join(", ")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Indexed Knowledge (clickable like Hermes Skills!) */}
                  <div>
                    <div className="mb-1 font-semibold text-[#facc15]">
                      Indexed Knowledge{" "}
                      <span className="font-normal text-[#71717a]">
                        (click any doc to inspect)
                      </span>
                    </div>
                    <div className="space-y-1">
                      {(
                        [
                          ["profile", docsByGroup.profile],
                          ["systems", docsByGroup.systems],
                          ["engineering", docsByGroup.engineering],
                        ] as const
                      ).map(([groupName, docs]) => (
                        <div
                          key={groupName}
                          className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5"
                        >
                          <span className="text-[#c2410c]">{groupName}:</span>
                          {docs.map((doc, idx) => (
                            <span key={doc.file} className="inline-flex items-center">
                              <button
                                type="button"
                                disabled={isStreaming || isLocked || isBooting}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void sendQuery(
                                    doc.queryPrompt,
                                    `cat ${doc.file}`
                                  );
                                }}
                                className="text-[#e4e4e7] underline decoration-white/15 underline-offset-4 transition-colors hover:text-[#facc15] hover:decoration-[#ea580c] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {doc.slug}
                              </button>
                              {idx < docs.length - 1 && (
                                <span className="text-[#52525b]">,</span>
                              )}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Runtime & Summary Footer */}
                  <div className="border-t border-white/10 pt-2 text-[11px]">
                    <div>
                      <span className="font-semibold text-[#facc15]">
                        Runtime:
                      </span>{" "}
                      <span className="text-[#e4e4e7]">
                        rag_core.wasm (167.8 KB)
                      </span>{" "}
                      <span className="text-[#71717a]">
                        · knowledge.bin (140.4 KB) · public corpus only
                      </span>
                    </div>
                    <div className="mt-0.5 text-[#71717a]">
                      10 tools · 8 public docs · 0 private repos ·{" "}
                      <button
                        type="button"
                        disabled={isStreaming || isBooting}
                        onClick={(e) => {
                          e.stopPropagation();
                          void sendQuery("/help");
                        }}
                        className="text-[#ea580c] hover:text-[#facc15] hover:underline"
                      >
                        /help
                      </button>{" "}
                      for commands
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* QUICK SLASH COMMAND LAUNCHER (visible once ready and before chat grows) */}
          {!isBooting && messages.length === 0 && (
            <div className="my-3 border border-white/10 bg-[#08080c] px-3.5 py-2.5">
              <div className="mb-1.5 text-[10.5px] tracking-[0.06em] text-[#71717a] uppercase">
                Quick Commands — click or type below (EN / ID supported)
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {HARNESS_PRESETS.map((preset) => (
                  <button
                    key={preset.cmd}
                    type="button"
                    disabled={isStreaming || isLocked}
                    onClick={(e) => {
                      e.stopPropagation();
                      void sendQuery(preset.prompt, preset.cmd);
                    }}
                    className="group flex items-baseline gap-2 px-1.5 py-0.5 text-left text-[11.5px] transition-colors hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span className="w-[74px] shrink-0 text-[#facc15] group-hover:underline">
                      {preset.cmd}
                    </span>
                    <span className="truncate text-[#82828c] group-hover:text-[#e4e4e7]">
                      {preset.shortDesc}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isStreaming}
                  onClick={(e) => {
                    e.stopPropagation();
                    void sendQuery("neofetch");
                  }}
                  className="group flex items-baseline gap-2 px-1.5 py-0.5 text-left text-[11.5px] transition-colors hover:bg-white/[0.04]"
                >
                  <span className="w-[74px] shrink-0 text-[#ea580c] group-hover:underline">
                    neofetch
                  </span>
                  <span className="truncate text-[#82828c] group-hover:text-[#e4e4e7]">
                    Inspect Twilight Forge runtime & stack card
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ── CONVERSATION & AGENTIC TOOL-CALL SCROLLBACK ──────────────── */}
          <div className="mt-3 space-y-4">
            {messages.map((msg) => {
              if (msg.kind === "user") {
                return (
                  <div
                    key={msg.id}
                    className="flex items-start gap-2 border-l-2 border-[#ea580c] bg-[#0c0c11] px-3 py-1.5 text-[12.5px] leading-relaxed"
                  >
                    <span
                      aria-hidden="true"
                      className="shrink-0 font-bold text-[#facc15] select-none"
                    >
                      ❯
                    </span>
                    <span className="min-w-0 flex-1 text-[#f5f5f7] [overflow-wrap:anywhere]">
                      {msg.commandLabel ?? msg.content}
                    </span>
                  </div>
                );
              }

              if (msg.kind === "system") {
                return (
                  <pre
                    key={msg.id}
                    className="ml-1 overflow-x-auto border-l border-white/15 pl-3.5 text-[11px] leading-[1.6] whitespace-pre text-[#a1a1aa]"
                  >
                    {msg.content}
                  </pre>
                );
              }

              // Assistant Turn: Full Agentic Harness Tool-Call Trace + Streamed Output
              const citations = msg.citations ?? [];
              const elapsedSec = msg.startedAt
                ? (
                    ((msg.finishedAt ?? nowTick) - msg.startedAt) /
                    1000
                  ).toFixed(1)
                : "0.0";

              return (
                <div key={msg.id} className="space-y-2">
                  {/* Agentic Tool Execution Trace Box */}
                  <div className="border border-white/10 bg-[#08080c] px-3 py-2 text-[11px] leading-[1.5]">
                    {/* Tool Step 1: Firewall */}
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span
                        className={
                          msg.isError && !msg.meta
                            ? "text-[#ea580c]"
                            : "text-[#facc15]"
                        }
                      >
                        {msg.isError && !msg.meta ? "✗" : "✓"}
                      </span>
                      <span className="text-[#a1a1aa]">
                        prompt_firewall::scan
                      </span>
                      <span className="text-[#52525b]">→</span>
                      {msg.isError && !msg.meta ? (
                        <span className="text-[#fdba74]">
                          blocked / rate-guarded
                        </span>
                      ) : (
                        <span className="text-[#71717a]">
                          PASS · lang={msg.meta?.lang ?? msg.langHint ?? "en"} ·
                          0 injections
                        </span>
                      )}
                    </div>

                    {/* Tool Step 2: Rust WASM Hybrid Search */}
                    {(!msg.isError || msg.meta) && (
                      <div className="mt-0.5">
                        <div className="flex flex-wrap items-center gap-x-2">
                          {msg.meta ? (
                            <span className="text-[#facc15]">✓</span>
                          ) : (
                            <span className="text-[#ea580c]">
                              {spinnerGlyph}
                            </span>
                          )}
                          <span className="text-[#a1a1aa]">
                            rag_core.wasm::search
                          </span>
                          <span className="text-[#52525b]">→</span>
                          {msg.meta ? (
                            <span className="text-[#d4d4d8]">
                              <span className="text-[#facc15]">
                                {msg.meta.mode}
                              </span>{" "}
                              · {msg.meta.retrievalMs.toFixed(2)}ms ·{" "}
                              {citations.length}{" "}
                              {citations.length === 1 ? "source" : "sources"}
                            </span>
                          ) : (
                            <span className="text-[#71717a]">
                              embedding 768d + scoring 22 chunks ({elapsedSec}s)...
                            </span>
                          )}
                        </div>

                        {/* Retrieved Source Tree */}
                        {citations.length > 0 && (
                          <div className="mt-1 ml-3.5 space-y-0.5 text-[10.5px] text-[#71717a]">
                            {citations.map((cit, idx) => (
                              <div
                                key={`${cit.docId}-${idx}`}
                                className="flex items-baseline gap-1.5 truncate"
                              >
                                <span className="shrink-0 text-[#52525b]">
                                  {idx === citations.length - 1 ? "└─" : "├─"}
                                </span>
                                <span className="truncate text-[#a1a1aa]">
                                  {cit.title || cit.docId}
                                </span>
                                {cit.sourceLabel && (
                                  <span className="hidden shrink-0 text-[#52525b] sm:inline">
                                    [{cit.sourceLabel}]
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Tool Step 3: Model Stream */}
                    {msg.meta && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2">
                        {msg.isStreaming ? (
                          <span className="text-[#ea580c]">{spinnerGlyph}</span>
                        ) : (
                          <span className="text-[#facc15]">
                            {msg.interrupted ? "^C" : "✓"}
                          </span>
                        )}
                        <span className="text-[#a1a1aa]">
                          {msg.meta.provider === "dev-extractive"
                            ? "runtime::extractive_fallback"
                            : "model::gemini-3.5-flash-lite"}
                        </span>
                        <span className="text-[#52525b]">→</span>
                        <span className="text-[#71717a]">
                          {msg.isStreaming
                            ? `streaming grounded output (${elapsedSec}s)...`
                            : msg.interrupted
                              ? `aborted by user (${elapsedSec}s)`
                              : `done in ${elapsedSec}s · output sanitized`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Flat Terminal Response Stream */}
                  <div
                    className={`ml-1 border-l pl-3.5 ${
                      msg.isError
                        ? "border-[#ea580c]/75 text-[#fdba74]"
                        : "border-[#c2410c]/45 text-[#e4e4e7]"
                    }`}
                  >
                    {renderTerminalContent(
                      msg.content,
                      msg.id,
                      Boolean(msg.isStreaming)
                    )}

                    {!msg.isStreaming && citations.length > 0 && (
                      <ForgeCitations citations={citations} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── 3. GUARD / LOCKOUT BANNER (429 / 403 / 503) ──────────────── */}
        {(guardNotice || isLocked) && (
          <div
            role="status"
            aria-live="polite"
            className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-t border-[#ea580c]/50 bg-[#180c06] px-4 py-1.5 text-[11px] text-[#fdba74]"
          >
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <span className="mr-1.5 font-semibold text-[#facc15]">
                [{isBanned ? "GUARD:BANNED" : "GUARD:LIMIT"}]
              </span>
              {guardNotice ??
                (isBanned
                  ? "Device suspended for 24h due to abuse detection."
                  : "Rate limit cooldown active.")}
            </span>
            {cooldownSec > 0 && (
              <span className="shrink-0 font-semibold text-[#facc15]">
                retry in {formatCountdown(cooldownSec)}
              </span>
            )}
          </div>
        )}

        {/* ── 4. HERMES / CLAUDE-CODE BORDERED INPUT PROMPT + TMUX BAR ─── */}
        <div className="relative z-20 shrink-0 border-t border-white/12 bg-[#07070a] px-3 pt-2 pb-2 sm:px-4">
          {/* Compact command strip */}
          <div className="mb-1.5 flex items-center gap-2 overflow-x-auto text-[10.5px] select-none">
            <span className="shrink-0 text-[#52525b]">cmd:</span>
            {HARNESS_PRESETS.map((preset) => (
              <button
                key={preset.cmd}
                type="button"
                disabled={isStreaming || isLocked || isBooting}
                onClick={() => void sendQuery(preset.prompt, preset.cmd)}
                className="shrink-0 text-[#82828c] transition-colors hover:text-[#facc15] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {preset.cmd}
              </button>
            ))}
            <button
              type="button"
              disabled={isStreaming || isBooting}
              onClick={() => void sendQuery("ls")}
              className="shrink-0 text-[#82828c] transition-colors hover:text-[#facc15] disabled:opacity-40"
            >
              ls
            </button>
            <button
              type="button"
              disabled={isStreaming || isBooting}
              onClick={() => void sendQuery("neofetch")}
              className="shrink-0 text-[#82828c] transition-colors hover:text-[#facc15] disabled:opacity-40"
            >
              neofetch
            </button>
            <button
              type="button"
              disabled={isStreaming || isBooting}
              onClick={() => void sendQuery("status")}
              className="shrink-0 text-[#82828c] transition-colors hover:text-[#facc15] disabled:opacity-40"
            >
              status
            </button>
            <button
              type="button"
              disabled={isStreaming || isBooting}
              onClick={() => void sendQuery("/help")}
              className="shrink-0 text-[#82828c] transition-colors hover:text-[#facc15] disabled:opacity-40"
            >
              /help
            </button>
          </div>

          {/* Bordered Hermes/Claude-Code Prompt Frame */}
          <form
            onSubmit={handleSubmit}
            className="border border-white/15 bg-[#050506] px-2.5 py-2 transition-colors focus-within:border-[#ea580c]/75"
          >
            <div className="mb-1 flex items-center justify-between text-[10px] text-[#52525b] select-none">
              <span>
                <span className="text-[#ea580c]">visitor@forge</span>:
                <span className="text-[#a855f7]">~/portfolio</span>
              </span>
              <span className="hidden sm:inline">
                tab complete · ↑↓ history · ^c stop
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="shrink-0 text-[14px] font-bold text-[#facc15] select-none"
              >
                ❯
              </span>

              <div className="relative min-w-0 flex-1">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  maxLength={MAX_INPUT_CHARS}
                  disabled={isLocked || isStreaming || isBooting}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder={
                    isBooting
                      ? "booting agent runtime... (press Enter to skip)"
                      : isBanned
                        ? "session locked (24h security policy)"
                        : cooldownSec > 0
                          ? `cooldown active (${formatCountdown(cooldownSec)})...`
                          : isStreaming
                            ? "agent executing... (^C to interrupt)"
                            : "Ask about Naufal (EN/ID) or run /grpc, cat 04, neofetch, /help..."
                  }
                  aria-label="Forge Agent command input"
                  className="w-full bg-transparent text-[12.5px] text-[#f5f5f7] placeholder:text-[#52525b] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                />
                {tabGhostSuffix && !isStreaming && !isBooting && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 flex items-center text-[12.5px]"
                  >
                    <span className="invisible">{input}</span>
                    <span className="text-[#52525b]">{tabGhostSuffix}</span>
                    <span className="ml-2 border border-white/10 px-1 text-[9.5px] text-[#71717a]">
                      Tab
                    </span>
                  </div>
                )}
              </div>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={abortActiveStream}
                  aria-label="Stop streaming response"
                  className="inline-flex h-6 shrink-0 items-center gap-1 border border-[#ea580c]/70 bg-[#ea580c]/15 px-2 text-[10.5px] font-semibold text-[#facc15] transition-colors hover:bg-[#ea580c]/25"
                >
                  <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                  <span>^C</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() || isLocked || isBooting}
                  aria-label="Run command"
                  className="inline-flex h-6 shrink-0 items-center gap-1 border border-white/15 bg-white/[0.03] px-2 text-[10.5px] text-[#a1a1aa] transition-colors hover:border-[#ea580c] hover:text-[#facc15] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">run</span>
                </button>
              )}
            </div>
          </form>
        </div>

        {/* ── 5. TMUX STATUSLINE ────────────────────────────────────────── */}
        <footer className="relative z-20 flex h-6 shrink-0 items-center justify-between border-t border-white/10 bg-[#0b0b10] px-3 text-[10px] tracking-[0.03em] text-[#71717a] select-none">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`shrink-0 px-1.5 py-px font-semibold ${statusModeBadge.cls}`}
            >
              {statusModeBadge.label}
            </span>
            <span className="truncate text-[#a1a1aa]">{telemetrySummary}</span>
          </div>
          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            <span className="text-[#52525b]">{sessionId}</span>
            <span>·</span>
            <span>^L clear</span>
            <span>·</span>
            <span>esc quit</span>
          </div>
        </footer>
      </section>
    </div>
  );
}
