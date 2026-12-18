import type { DeviceIdentity } from "./device-identity";
import { isLocalHostname } from "./turnstile";

export const RATE_LIMITS = {
  DEVICE_PER_MINUTE: 5,
  DEVICE_PER_DAY: 25,
  SUBNET_PER_MINUTE: 20,
  SUBNET_PER_DAY: 100,
  GLOBAL_PER_DAY: 500,
} as const;

export const RISK_WEIGHTS = {
  PROMPT_INJECTION: 40,
  TURNSTILE_FAILED: 35,
  ORIGIN_FORBIDDEN: 35,
  HONEYPOT: 35,
  BURST_RATE_LIMIT: 20,
  COOLDOWN_VIOLATION: 20,
  OFF_TOPIC_ABUSE: 15,
  COOKIE_WIPE_EVASION: 10,
} as const;

const MINUTE_WINDOW_SEC = 60;
const DAY_WINDOW_SEC = 86_400;
const SEEN_TTL_SEC = 2_592_000; // 30 days
const RISK_TTL_SEC = 86_400; // 24 hours
const COOLDOWN_THRESHOLD = 60;
const COOLDOWN_TTL_SEC = 900; // 15 minutes
const BAN_THRESHOLD = 100;
const BAN_TTL_SEC = 86_400; // 24 hours

const UPSTASH_TIMEOUT_MS = 3500;
const WEBHOOK_TIMEOUT_MS = 3000;
const MAX_MEMORY_KEYS = 5000;

type RedisCommand = string[];

interface RateLimitStore {
  pipeline(commands: RedisCommand[]): Promise<unknown[]>;
}

interface MemoryEntry {
  value: string;
  expiresAtMs: number | null;
}

interface GlobalWithMemoryStore {
  __forgeRateLimitMemoryMap?: Map<string, MemoryEntry>;
}

const globalForStore = globalThis as typeof globalThis & GlobalWithMemoryStore;

export type RateLimitBlockCode =
  | "DEVICE_BANNED"
  | "COOLDOWN_ACTIVE"
  | "RATE_LIMITED"
  | "GLOBAL_DAILY_CAP"
  | "RATE_LIMITER_UNAVAILABLE";

export interface RateLimitDecision {
  allowed: boolean;
  backend: "upstash" | "memory" | "unavailable";
  status?: 403 | 429 | 503;
  code?: RateLimitBlockCode;
  error?: string;
  retryAfterSec?: number;
  banned?: boolean;
  riskScore: number;
}

export interface RiskUpdateResult {
  applied: boolean;
  riskScore: number;
  cooldownActive: boolean;
  banned: boolean;
  retryAfterSec: number;
}

interface UpstashPipelineItem {
  result?: unknown;
  error?: string;
}

class RateLimiterUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RateLimiterUnavailableError";
  }
}

class UpstashRedisStore implements RateLimitStore {
  private readonly pipelineUrl: string;
  private readonly token: string;

  constructor(restUrl: string, token: string) {
    this.pipelineUrl = `${restUrl.replace(/\/+$/, "")}/pipeline`;
    this.token = token;
  }

  async pipeline(commands: RedisCommand[]): Promise<unknown[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, UPSTASH_TIMEOUT_MS);

    try {
      const response = await fetch(this.pipelineUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(commands),
        signal: controller.signal,
        cache: "no-store",
      });

      if (!response.ok) {
        throw new RateLimiterUnavailableError(
          `Upstash pipeline returned HTTP ${response.status}`
        );
      }

      const parsed = (await response.json()) as unknown;
      if (!Array.isArray(parsed) || parsed.length !== commands.length) {
        throw new RateLimiterUnavailableError("Malformed Upstash pipeline response");
      }

      return parsed.map((entry: unknown) => {
        const item = entry as UpstashPipelineItem;
        if (item && typeof item === "object" && typeof item.error === "string" && item.error) {
          throw new RateLimiterUnavailableError(`Upstash command error: ${item.error}`);
        }
        return item && typeof item === "object" ? (item.result ?? null) : null;
      });
    } catch (err: unknown) {
      if (err instanceof RateLimiterUnavailableError) {
        throw err;
      }
      throw new RateLimiterUnavailableError("Failed to contact Upstash Redis");
    } finally {
      clearTimeout(timer);
    }
  }
}

class InMemoryRedisStore implements RateLimitStore {
  private readonly map: Map<string, MemoryEntry>;

  constructor() {
    if (!globalForStore.__forgeRateLimitMemoryMap) {
      globalForStore.__forgeRateLimitMemoryMap = new Map<string, MemoryEntry>();
    }
    this.map = globalForStore.__forgeRateLimitMemoryMap;
  }

  private getValidEntry(key: string, nowMs: number): MemoryEntry | null {
    const entry = this.map.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAtMs !== null && entry.expiresAtMs <= nowMs) {
      this.map.delete(key);
      return null;
    }
    return entry;
  }

  private pruneIfOversized(nowMs: number): void {
    if (this.map.size <= MAX_MEMORY_KEYS) {
      return;
    }
    for (const [key, entry] of this.map.entries()) {
      if (entry.expiresAtMs !== null && entry.expiresAtMs <= nowMs) {
        this.map.delete(key);
      }
    }
  }

  async pipeline(commands: RedisCommand[]): Promise<unknown[]> {
    const nowMs = Date.now();
    this.pruneIfOversized(nowMs);

    const results: unknown[] = [];
    for (const cmd of commands) {
      const op = (cmd[0] ?? "").toUpperCase();
      const key = cmd[1] ?? "";

      if (op === "GET") {
        const entry = this.getValidEntry(key, nowMs);
        results.push(entry ? entry.value : null);
      } else if (op === "TTL") {
        const entry = this.getValidEntry(key, nowMs);
        if (!entry) {
          results.push(-2);
        } else if (entry.expiresAtMs === null) {
          results.push(-1);
        } else {
          results.push(Math.max(1, Math.ceil((entry.expiresAtMs - nowMs) / 1000)));
        }
      } else if (op === "SET") {
        const value = cmd[2] ?? "";
        let exSec: number | null = null;
        let onlyIfAbsent = false;
        for (let i = 3; i < cmd.length; i += 1) {
          const flag = (cmd[i] ?? "").toUpperCase();
          if (flag === "EX" && i + 1 < cmd.length) {
            const parsedSec = Number.parseInt(cmd[i + 1], 10);
            if (Number.isFinite(parsedSec) && parsedSec > 0) {
              exSec = parsedSec;
            }
            i += 1;
          } else if (flag === "NX") {
            onlyIfAbsent = true;
          }
        }
        const existing = this.getValidEntry(key, nowMs);
        if (onlyIfAbsent && existing !== null) {
          results.push(null);
        } else {
          this.map.set(key, {
            value,
            expiresAtMs: exSec !== null ? nowMs + exSec * 1000 : null,
          });
          results.push("OK");
        }
      } else if (op === "INCR" || op === "INCRBY") {
        const delta = op === "INCRBY" ? Number.parseInt(cmd[2] ?? "0", 10) : 1;
        const existing = this.getValidEntry(key, nowMs);
        const current = existing ? Number.parseInt(existing.value, 10) : 0;
        const nextVal = (Number.isFinite(current) ? current : 0) + (Number.isFinite(delta) ? delta : 0);
        this.map.set(key, {
          value: String(nextVal),
          expiresAtMs: existing ? existing.expiresAtMs : null,
        });
        results.push(nextVal);
      } else if (op === "EXPIRE") {
        const ttlSec = Number.parseInt(cmd[2] ?? "0", 10);
        const existing = this.getValidEntry(key, nowMs);
        if (!existing || !Number.isFinite(ttlSec) || ttlSec <= 0) {
          results.push(0);
        } else {
          existing.expiresAtMs = nowMs + ttlSec * 1000;
          results.push(1);
        }
      } else {
        results.push(null);
      }
    }

    return results;
  }
}

function isLocalRequestHost(req: Request): boolean {
  const hostHeader = req.headers.get("host")?.trim();
  if (hostHeader) {
    try {
      const parsed = new URL(`http://${hostHeader}`);
      if (isLocalHostname(parsed.hostname)) {
        return true;
      }
    } catch {
      // Ignore malformed host header
    }
  }
  try {
    const parsedUrl = new URL(req.url);
    return isLocalHostname(parsedUrl.hostname);
  } catch {
    return false;
  }
}

function resolveStore(
  req: Request
): { store: RateLimitStore; backend: "upstash" | "memory" } | null {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    return {
      store: new UpstashRedisStore(upstashUrl, upstashToken),
      backend: "upstash",
    };
  }

  // Fail closed on Vercel deployments if Upstash Redis is not configured.
  if (process.env.VERCEL === "1") {
    return null;
  }

  const allowMemoryFallback =
    process.env.NODE_ENV !== "production" ||
    process.env.LOCAL_MEMORY_RATE_LIMIT === "true" ||
    isLocalRequestHost(req);

  if (allowMemoryFallback) {
    return {
      store: new InMemoryRedisStore(),
      backend: "memory",
    };
  }

  return null;
}

function toInt(value: unknown, fallback: number = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

function keysFor(identity: DeviceIdentity) {
  return {
    ban: `forge:ban:${identity.deviceHash}`,
    cooldown: `forge:cooldown:${identity.deviceHash}`,
    seen: `forge:seen:${identity.deviceHash}`,
    risk: `forge:risk:${identity.deviceHash}`,
    devMin: `forge:rl:dev:m:${identity.deviceHash}`,
    devDay: `forge:rl:dev:d:${identity.deviceHash}`,
    subMin: `forge:rl:sub:m:${identity.ipSubnetHash}`,
    subDay: `forge:rl:sub:d:${identity.ipSubnetHash}`,
    globalDay: "forge:rl:global:d",
  };
}

function fireSecurityBanWebhook(
  identity: DeviceIdentity,
  riskScore: number,
  reason: string
): void {
  const webhookUrl = process.env.SECURITY_ALERT_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return;
  }

  try {
    const parsed = new URL(webhookUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return;
    }
  } catch {
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, WEBHOOK_TIMEOUT_MS);

  const redactedPayload = {
    event: "forge_device_banned",
    timestamp: new Date().toISOString(),
    deviceHashPrefix: identity.deviceHashShort,
    ipSubnetPrefix: identity.ipSubnetShort,
    riskScore,
    reason,
    banDurationSec: BAN_TTL_SEC,
    country: identity.country,
    asn: identity.asn,
  };

  void fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(redactedPayload),
    signal: controller.signal,
    cache: "no-store",
  })
    .catch(() => {
      // Non-blocking best-effort alert; never interrupt API responses.
    })
    .finally(() => {
      clearTimeout(timer);
    });
}

async function applyRiskDelta(
  store: RateLimitStore,
  identity: DeviceIdentity,
  delta: number,
  reason: string
): Promise<RiskUpdateResult> {
  const k = keysFor(identity);
  const res = await store.pipeline([
    ["TTL", k.ban],
    ["SET", k.risk, "0", "EX", String(RISK_TTL_SEC), "NX"],
    ["INCRBY", k.risk, String(delta)],
    ["EXPIRE", k.risk, String(RISK_TTL_SEC)],
    ["SET", k.seen, "1", "EX", String(SEEN_TTL_SEC)],
  ]);

  const prevBanTtl = toInt(res[0], -2);
  const newRisk = toInt(res[2], delta);

  if (newRisk >= BAN_THRESHOLD) {
    await store.pipeline([["SET", k.ban, "1", "EX", String(BAN_TTL_SEC)]]);
    if (prevBanTtl <= 0) {
      fireSecurityBanWebhook(identity, newRisk, reason);
    }
    return {
      applied: true,
      riskScore: newRisk,
      cooldownActive: true,
      banned: true,
      retryAfterSec: BAN_TTL_SEC,
    };
  }

  if (newRisk >= COOLDOWN_THRESHOLD) {
    await store.pipeline([["SET", k.cooldown, "1", "EX", String(COOLDOWN_TTL_SEC)]]);
    return {
      applied: true,
      riskScore: newRisk,
      cooldownActive: true,
      banned: false,
      retryAfterSec: COOLDOWN_TTL_SEC,
    };
  }

  return {
    applied: true,
    riskScore: newRisk,
    cooldownActive: false,
    banned: false,
    retryAfterSec: 0,
  };
}

export async function recordRiskViolation(
  req: Request,
  identity: DeviceIdentity,
  reason: string,
  delta: number
): Promise<RiskUpdateResult> {
  const resolved = resolveStore(req);
  if (!resolved) {
    return {
      applied: false,
      riskScore: delta,
      cooldownActive: false,
      banned: false,
      retryAfterSec: 0,
    };
  }

  try {
    return await applyRiskDelta(resolved.store, identity, delta, reason);
  } catch {
    return {
      applied: false,
      riskScore: delta,
      cooldownActive: false,
      banned: false,
      retryAfterSec: 0,
    };
  }
}

export async function evaluateRateLimitAndRisk(
  req: Request,
  identity: DeviceIdentity
): Promise<RateLimitDecision> {
  const resolved = resolveStore(req);
  if (!resolved) {
    return {
      allowed: false,
      backend: "unavailable",
      status: 503,
      code: "RATE_LIMITER_UNAVAILABLE",
      error: "Security rate limiter is unavailable in this environment.",
      riskScore: 0,
    };
  }

  const { store, backend } = resolved;
  const k = keysFor(identity);

  try {
    const snap = await store.pipeline([
      ["TTL", k.ban],
      ["TTL", k.cooldown],
      ["GET", k.seen],
      ["GET", k.risk],
      ["GET", k.devMin],
      ["TTL", k.devMin],
      ["GET", k.devDay],
      ["TTL", k.devDay],
      ["GET", k.subMin],
      ["TTL", k.subMin],
      ["GET", k.subDay],
      ["TTL", k.subDay],
      ["GET", k.globalDay],
      ["TTL", k.globalDay],
    ]);

    const banTtl = toInt(snap[0], -2);
    const cooldownTtl = toInt(snap[1], -2);
    const seenVal = snap[2];
    let currentRisk = toInt(snap[3], 0);
    const devMinCount = toInt(snap[4], 0);
    const devMinTtl = toInt(snap[5], -2);
    const devDayCount = toInt(snap[6], 0);
    const devDayTtl = toInt(snap[7], -2);
    const subMinCount = toInt(snap[8], 0);
    const subMinTtl = toInt(snap[9], -2);
    const subDayCount = toInt(snap[10], 0);
    const subDayTtl = toInt(snap[11], -2);
    const globalDayCount = toInt(snap[12], 0);
    const globalDayTtl = toInt(snap[13], -2);

    // 1. Existing 24h device ban (checked first so banned devices never burn subnet/global quota)
    if (banTtl > 0) {
      return {
        allowed: false,
        backend,
        status: 403,
        code: "DEVICE_BANNED",
        error: "This device has been temporarily blocked due to repeated security violations.",
        retryAfterSec: banTtl,
        banned: true,
        riskScore: Math.max(currentRisk, BAN_THRESHOLD),
      };
    }

    // 2. Active 15m cooldown (repeatedly hammering during cooldown escalates toward 24h ban)
    if (cooldownTtl > 0) {
      const escalation = await applyRiskDelta(
        store,
        identity,
        RISK_WEIGHTS.COOLDOWN_VIOLATION,
        "cooldown_violation"
      );
      if (escalation.banned) {
        return {
          allowed: false,
          backend,
          status: 403,
          code: "DEVICE_BANNED",
          error: "This device has been temporarily blocked due to repeated security violations.",
          retryAfterSec: BAN_TTL_SEC,
          banned: true,
          riskScore: escalation.riskScore,
        };
      }
      return {
        allowed: false,
        backend,
        status: 429,
        code: "COOLDOWN_ACTIVE",
        error: "Temporary security cooldown is active. Please wait before sending another query.",
        retryAfterSec: cooldownTtl,
        riskScore: escalation.riskScore,
      };
    }

    // 3. Cookie-wipe / Incognito evasion detection (device already seen without valid signed cookie)
    if (seenVal !== null && !identity.hasValidCookie) {
      const evasion = await applyRiskDelta(
        store,
        identity,
        RISK_WEIGHTS.COOKIE_WIPE_EVASION,
        identity.cookieTampered ? "cookie_tampered" : "cookie_wipe_evasion"
      );
      currentRisk = evasion.riskScore;
      if (evasion.banned) {
        return {
          allowed: false,
          backend,
          status: 403,
          code: "DEVICE_BANNED",
          error: "This device has been temporarily blocked due to repeated security violations.",
          retryAfterSec: BAN_TTL_SEC,
          banned: true,
          riskScore: currentRisk,
        };
      }
      if (evasion.cooldownActive) {
        return {
          allowed: false,
          backend,
          status: 429,
          code: "COOLDOWN_ACTIVE",
          error: "Temporary security cooldown is active. Please wait before sending another query.",
          retryAfterSec: COOLDOWN_TTL_SEC,
          riskScore: currentRisk,
        };
      }
    }

    // 4. Global daily hard cap
    if (globalDayCount >= RATE_LIMITS.GLOBAL_PER_DAY) {
      return {
        allowed: false,
        backend,
        status: 429,
        code: "GLOBAL_DAILY_CAP",
        error: "Forge Terminal has reached today's global query capacity. Please try again later.",
        retryAfterSec: globalDayTtl > 0 ? globalDayTtl : DAY_WINDOW_SEC,
        riskScore: currentRisk,
      };
    }

    // 5. Per-device burst limit (5 / 60s) -> increments risk +20
    if (devMinCount >= RATE_LIMITS.DEVICE_PER_MINUTE) {
      const burstPenalty = await applyRiskDelta(
        store,
        identity,
        RISK_WEIGHTS.BURST_RATE_LIMIT,
        "burst_rate_limit"
      );
      if (burstPenalty.banned) {
        return {
          allowed: false,
          backend,
          status: 403,
          code: "DEVICE_BANNED",
          error: "This device has been temporarily blocked due to repeated security violations.",
          retryAfterSec: BAN_TTL_SEC,
          banned: true,
          riskScore: burstPenalty.riskScore,
        };
      }
      if (burstPenalty.cooldownActive) {
        return {
          allowed: false,
          backend,
          status: 429,
          code: "COOLDOWN_ACTIVE",
          error: "Temporary security cooldown is active. Please wait before sending another query.",
          retryAfterSec: COOLDOWN_TTL_SEC,
          riskScore: burstPenalty.riskScore,
        };
      }
      return {
        allowed: false,
        backend,
        status: 429,
        code: "RATE_LIMITED",
        error: "Too many queries in a short window. Please wait before trying again.",
        retryAfterSec: devMinTtl > 0 ? devMinTtl : MINUTE_WINDOW_SEC,
        riskScore: burstPenalty.riskScore,
      };
    }

    // 6. Per-device daily limit (25 / 24h)
    if (devDayCount >= RATE_LIMITS.DEVICE_PER_DAY) {
      return {
        allowed: false,
        backend,
        status: 429,
        code: "RATE_LIMITED",
        error: "Daily per-device query quota reached. Please come back tomorrow.",
        retryAfterSec: devDayTtl > 0 ? devDayTtl : DAY_WINDOW_SEC,
        riskScore: currentRisk,
      };
    }

    // 7. Per-/24 subnet burst & daily limits (anti-collateral corporate NAT protection: no device risk added)
    if (subMinCount >= RATE_LIMITS.SUBNET_PER_MINUTE) {
      return {
        allowed: false,
        backend,
        status: 429,
        code: "RATE_LIMITED",
        error: "Shared network burst limit reached. Please retry in a moment.",
        retryAfterSec: subMinTtl > 0 ? subMinTtl : MINUTE_WINDOW_SEC,
        riskScore: currentRisk,
      };
    }

    if (subDayCount >= RATE_LIMITS.SUBNET_PER_DAY) {
      return {
        allowed: false,
        backend,
        status: 429,
        code: "RATE_LIMITED",
        error: "Shared network daily query quota reached. Please try again tomorrow.",
        retryAfterSec: subDayTtl > 0 ? subDayTtl : DAY_WINDOW_SEC,
        riskScore: currentRisk,
      };
    }

    // 8. Commit counters atomically in one pipeline
    await store.pipeline([
      ["SET", k.seen, "1", "EX", String(SEEN_TTL_SEC)],
      ["SET", k.devMin, "0", "EX", String(MINUTE_WINDOW_SEC), "NX"],
      ["INCR", k.devMin],
      ["SET", k.devDay, "0", "EX", String(DAY_WINDOW_SEC), "NX"],
      ["INCR", k.devDay],
      ["SET", k.subMin, "0", "EX", String(MINUTE_WINDOW_SEC), "NX"],
      ["INCR", k.subMin],
      ["SET", k.subDay, "0", "EX", String(DAY_WINDOW_SEC), "NX"],
      ["INCR", k.subDay],
      ["SET", k.globalDay, "0", "EX", String(DAY_WINDOW_SEC), "NX"],
      ["INCR", k.globalDay],
    ]);

    return {
      allowed: true,
      backend,
      riskScore: currentRisk,
    };
  } catch {
    return {
      allowed: false,
      backend: "unavailable",
      status: 503,
      code: "RATE_LIMITER_UNAVAILABLE",
      error: "Security rate limiter temporarily unavailable. Please retry shortly.",
      riskScore: 0,
    };
  }
}
