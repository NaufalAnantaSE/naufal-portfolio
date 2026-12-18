const PROD_ALLOWED_ORIGINS = [
  "https://www.naufalananta.software",
  "https://naufalananta.software",
  "https://naufalananta.cv",
  "https://www.naufalananta.cv",
  "https://anantanaufal.tech",
  "https://www.anantanaufal.tech",
] as const;

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_TIMEOUT_MS = 4000;

export interface OriginCheckResult {
  allowed: boolean;
  reason: string;
  origin: string | null;
}

export interface TurnstileVerificationResult {
  verified: boolean;
  mode: "enforced" | "dev-bypass";
  errorCodes: string[];
}

interface TurnstileSiteVerifyResponse {
  success?: boolean;
  "error-codes"?: unknown;
}

function normalizeOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower === "[::1]"
  );
}

function parseRequestHost(req: Request): { hostname: string; port: string } {
  const hostHeader = req.headers.get("host")?.trim();
  if (hostHeader) {
    try {
      const parsed = new URL(`http://${hostHeader}`);
      return { hostname: parsed.hostname.toLowerCase(), port: parsed.port };
    } catch {
      // Fall through to req.url parsing
    }
  }
  try {
    const parsed = new URL(req.url);
    return { hostname: parsed.hostname.toLowerCase(), port: parsed.port };
  } catch {
    return { hostname: "", port: "" };
  }
}

function buildAllowedOrigins(req: Request): {
  allowedSet: Set<string>;
  isLocalContext: boolean;
} {
  const allowedSet = new Set<string>(PROD_ALLOWED_ORIGINS);

  const envCsv = process.env.ALLOWED_ORIGINS?.trim();
  if (envCsv) {
    for (const entry of envCsv.split(",")) {
      const normalized = normalizeOrigin(entry.trim());
      if (normalized) {
        allowedSet.add(normalized);
      }
    }
  }

  const { hostname, port } = parseRequestHost(req);
  const isLocalHost = isLocalHostname(hostname);
  const isLocalContext =
    process.env.VERCEL !== "1" &&
    (process.env.NODE_ENV !== "production" || isLocalHost);

  if (isLocalContext) {
    allowedSet.add("http://localhost:3000");
    allowedSet.add("http://127.0.0.1:3000");
    if (isLocalHost) {
      const portSuffix = port ? `:${port}` : "";
      allowedSet.add(`http://localhost${portSuffix}`);
      allowedSet.add(`http://127.0.0.1${portSuffix}`);
    }
  }

  return { allowedSet, isLocalContext };
}

export function verifyRequestOrigin(req: Request): OriginCheckResult {
  const secFetchSite = req.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return {
      allowed: false,
      reason: "cross_site_blocked",
      origin: req.headers.get("origin"),
    };
  }

  const { allowedSet, isLocalContext } = buildAllowedOrigins(req);

  const originHeader = req.headers.get("origin")?.trim() ?? null;
  if (originHeader !== null) {
    const normalized = normalizeOrigin(originHeader);
    if (!normalized || !allowedSet.has(normalized)) {
      return {
        allowed: false,
        reason: "origin_not_allowlisted",
        origin: originHeader,
      };
    }
    return {
      allowed: true,
      reason: "origin_allowlisted",
      origin: normalized,
    };
  }

  const refererHeader = req.headers.get("referer")?.trim() ?? null;
  if (refererHeader !== null) {
    const normalized = normalizeOrigin(refererHeader);
    if (!normalized || !allowedSet.has(normalized)) {
      return {
        allowed: false,
        reason: "referer_not_allowlisted",
        origin: refererHeader,
      };
    }
    return {
      allowed: true,
      reason: "referer_allowlisted",
      origin: normalized,
    };
  }

  if (isLocalContext) {
    return {
      allowed: true,
      reason: "local_no_origin_header",
      origin: null,
    };
  }

  return {
    allowed: false,
    reason: "missing_origin_and_referer",
    origin: null,
  };
}

export function isHoneypotTriggered(website: unknown): boolean {
  if (website === undefined || website === null || website === "") {
    return false;
  }
  if (typeof website === "string") {
    return website.length > 0;
  }
  return true;
}

export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string
): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) {
    return {
      verified: true,
      mode: "dev-bypass",
      errorCodes: [],
    };
  }

  const trimmedToken = typeof token === "string" ? token.trim() : "";
  if (trimmedToken.length < 10 || trimmedToken.length > 4096) {
    return {
      verified: false,
      mode: "enforced",
      errorCodes: ["missing-input-response"],
    };
  }

  const formBody = new URLSearchParams();
  formBody.set("secret", secretKey);
  formBody.set("response", trimmedToken);
  if (remoteIp) {
    formBody.set("remoteip", remoteIp);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, TURNSTILE_TIMEOUT_MS);

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formBody.toString(),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        verified: false,
        mode: "enforced",
        errorCodes: [`siteverify-http-${response.status}`],
      };
    }

    const data = (await response.json()) as TurnstileSiteVerifyResponse;
    const errorCodes = Array.isArray(data["error-codes"])
      ? data["error-codes"].filter((item): item is string => typeof item === "string")
      : [];

    return {
      verified: data.success === true,
      mode: "enforced",
      errorCodes,
    };
  } catch {
    return {
      verified: false,
      mode: "enforced",
      errorCodes: ["siteverify-network-error"],
    };
  } finally {
    clearTimeout(timer);
  }
}
