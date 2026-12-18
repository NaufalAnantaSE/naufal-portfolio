import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const FORGE_SESSION_COOKIE_NAME = "na_forge_sid";
export const FORGE_SESSION_COOKIE_MAX_AGE_SEC = 2_592_000; // 30 days
const COOKIE_VERSION = "v1";
const DEVICE_FP_HEX_REGEX = /^[a-f0-9]{64}$/;

export class HmacSecretMissingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HmacSecretMissingError";
  }
}

interface GlobalWithForgeSecret {
  __forgeEphemeralHmacSecret?: string;
}

const globalForSecret = globalThis as typeof globalThis & GlobalWithForgeSecret;

export interface SessionCookieStatus {
  present: boolean;
  valid: boolean;
  matchesDevice: boolean;
  tampered: boolean;
  issuedAt: number | null;
}

export interface DeviceIdentity {
  deviceHash: string;
  deviceHashShort: string;
  ipSubnetHash: string;
  ipSubnetShort: string;
  hasCookieHeader: boolean;
  hasValidCookie: boolean;
  cookieTampered: boolean;
  isSecure: boolean;
  clientIpForTurnstile: string | undefined;
  country: string;
  asn: string;
}

function getHmacSecret(): string {
  const configured = process.env.CHAT_HMAC_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.VERCEL === "1") {
    throw new HmacSecretMissingError(
      "CHAT_HMAC_SECRET (minimum 16 characters) must be configured in Vercel deployments."
    );
  }
  if (!globalForSecret.__forgeEphemeralHmacSecret) {
    globalForSecret.__forgeEphemeralHmacSecret = randomBytes(32).toString("hex");
  }
  return globalForSecret.__forgeEphemeralHmacSecret;
}

function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function hmacSha256Hex(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0 || a.length % 2 !== 0) {
    return false;
  }
  if (!/^[a-f0-9]+$/i.test(a) || !/^[a-f0-9]+$/i.test(b)) {
    return false;
  }
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

export function isValidDeviceFpHash(value: unknown): value is string {
  return typeof value === "string" && DEVICE_FP_HEX_REGEX.test(value);
}

export function deriveDeviceHash(deviceFpHash: string): string {
  const serverSalt = sha256Hex(`forge-device-salt:v1|${getHmacSecret()}`);
  return sha256Hex(`${deviceFpHash}|${serverSalt}`);
}

function parseCookieValue(cookieHeader: string | null, cookieName: string): string | null {
  if (!cookieHeader) {
    return null;
  }
  const segments = cookieHeader.split(";");
  for (const segment of segments) {
    const eqIdx = segment.indexOf("=");
    if (eqIdx <= 0) {
      continue;
    }
    const name = segment.slice(0, eqIdx).trim();
    if (name !== cookieName) {
      continue;
    }
    const rawVal = segment.slice(eqIdx + 1).trim();
    try {
      return decodeURIComponent(rawVal);
    } catch {
      return rawVal;
    }
  }
  return null;
}

export function signSessionCookieToken(
  deviceHash: string,
  nowSec: number = Math.floor(Date.now() / 1000)
): string {
  const payload = `${COOKIE_VERSION}.${deviceHash}.${nowSec}`;
  const sig = hmacSha256Hex(getHmacSecret(), payload);
  return `${payload}.${sig}`;
}

export function verifySessionCookie(
  cookieHeader: string | null,
  expectedDeviceHash: string
): SessionCookieStatus {
  const rawToken = parseCookieValue(cookieHeader, FORGE_SESSION_COOKIE_NAME);
  if (!rawToken) {
    return {
      present: false,
      valid: false,
      matchesDevice: false,
      tampered: false,
      issuedAt: null,
    };
  }

  const parts = rawToken.split(".");
  if (parts.length !== 4) {
    return {
      present: true,
      valid: false,
      matchesDevice: false,
      tampered: true,
      issuedAt: null,
    };
  }

  const [version, cookieDeviceHash, issuedAtStr, signature] = parts;
  if (version !== COOKIE_VERSION || !DEVICE_FP_HEX_REGEX.test(cookieDeviceHash)) {
    return {
      present: true,
      valid: false,
      matchesDevice: false,
      tampered: true,
      issuedAt: null,
    };
  }

  const issuedAt = Number.parseInt(issuedAtStr, 10);
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    !Number.isFinite(issuedAt) ||
    String(issuedAt) !== issuedAtStr ||
    issuedAt > nowSec + 300 ||
    nowSec - issuedAt > FORGE_SESSION_COOKIE_MAX_AGE_SEC
  ) {
    return {
      present: true,
      valid: false,
      matchesDevice: false,
      tampered: true,
      issuedAt: Number.isFinite(issuedAt) ? issuedAt : null,
    };
  }

  const expectedSig = hmacSha256Hex(
    getHmacSecret(),
    `${version}.${cookieDeviceHash}.${issuedAtStr}`
  );
  const sigMatches = constantTimeHexEqual(signature, expectedSig);
  const matchesDevice = constantTimeHexEqual(cookieDeviceHash, expectedDeviceHash);

  return {
    present: true,
    valid: sigMatches,
    matchesDevice,
    tampered: !sigMatches || !matchesDevice,
    issuedAt,
  };
}

export function isSecureRequest(req: Request): boolean {
  if (req.url.startsWith("https://")) {
    return true;
  }
  const forwardedProto = req.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  return forwardedProto === "https";
}

export function buildSessionCookieHeader(deviceHash: string, isSecure: boolean): string {
  const token = signSessionCookieToken(deviceHash);
  const base = `${FORGE_SESSION_COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${FORGE_SESSION_COOKIE_MAX_AGE_SEC}`;
  return isSecure ? `${base}; Secure` : base;
}

function cleanRawIp(raw: string): string {
  let trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    const closeIdx = trimmed.indexOf("]");
    if (closeIdx > 1) {
      trimmed = trimmed.slice(1, closeIdx);
    }
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(trimmed)) {
    trimmed = trimmed.slice(0, trimmed.lastIndexOf(":"));
  }
  if (trimmed.toLowerCase().startsWith("::ffff:")) {
    trimmed = trimmed.slice(7);
  }
  if (trimmed === "::1") {
    return "127.0.0.1";
  }
  return trimmed;
}

export function extractClientIp(req: Request): string {
  const candidates = [
    req.headers.get("x-vercel-forwarded-for"),
    req.headers.get("x-forwarded-for"),
    req.headers.get("x-real-ip"),
    req.headers.get("cf-connecting-ip"),
  ];
  for (const headerVal of candidates) {
    if (!headerVal) {
      continue;
    }
    const first = headerVal.split(",")[0]?.trim();
    if (first) {
      return cleanRawIp(first);
    }
  }
  return "127.0.0.1";
}

function isLocalIp(ip: string): boolean {
  return (
    ip === "127.0.0.1" ||
    ip.startsWith("127.") ||
    ip === "::1" ||
    ip === "0.0.0.0" ||
    ip === "localhost"
  );
}

function expandIpv6ToGroups(ip: string): string[] | null {
  const zoneIdx = ip.indexOf("%");
  const withoutZone = zoneIdx >= 0 ? ip.slice(0, zoneIdx) : ip;
  const parts = withoutZone.split("::");
  if (parts.length > 2) {
    return null;
  }

  const left = parts[0] ? parts[0].split(":").filter((s) => s.length > 0) : [];
  const right =
    parts.length === 2 && parts[1]
      ? parts[1].split(":").filter((s) => s.length > 0)
      : [];

  if (parts.length === 1 && left.length !== 8) {
    return null;
  }

  const missing = 8 - (left.length + right.length);
  if (missing < 0) {
    return null;
  }

  const combined = [
    ...left,
    ...Array.from({ length: parts.length === 2 ? missing : 0 }, () => "0"),
    ...right,
  ];
  if (combined.length !== 8) {
    return null;
  }

  const normalized: string[] = [];
  for (const group of combined) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) {
      return null;
    }
    normalized.push(group.toLowerCase().padStart(4, "0"));
  }
  return normalized;
}

export function normalizeIpToSubnet(rawIp: string): string {
  const ip = cleanRawIp(rawIp);
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (ipv4Match) {
    const octets = [
      Number.parseInt(ipv4Match[1], 10),
      Number.parseInt(ipv4Match[2], 10),
      Number.parseInt(ipv4Match[3], 10),
      Number.parseInt(ipv4Match[4], 10),
    ];
    if (octets.every((n) => n >= 0 && n <= 255)) {
      return `ipv4:${octets[0]}.${octets[1]}.${octets[2]}.0/24`;
    }
  }

  if (ip.includes(":")) {
    const groups = expandIpv6ToGroups(ip);
    if (groups) {
      return `ipv6:${groups[0]}:${groups[1]}:${groups[2]}::/48`;
    }
  }

  return "unknown:subnet";
}

export function deriveIpSubnetHash(rawIp: string): string {
  const subnetPrefix = normalizeIpToSubnet(rawIp);
  const serverSalt = sha256Hex(`forge-subnet-salt:v1|${getHmacSecret()}`);
  return sha256Hex(`${subnetPrefix}|${serverSalt}`);
}

export function resolveDeviceIdentity(req: Request, deviceFpHash: string): DeviceIdentity {
  const deviceHash = deriveDeviceHash(deviceFpHash);
  const rawIp = extractClientIp(req);
  const ipSubnetHash = deriveIpSubnetHash(rawIp);
  const cookieHeader = req.headers.get("cookie");
  const cookieStatus = verifySessionCookie(cookieHeader, deviceHash);

  const country =
    req.headers.get("x-vercel-ip-country")?.trim() ||
    req.headers.get("cf-ipcountry")?.trim() ||
    "unknown";
  const asn = req.headers.get("x-vercel-ip-as-number")?.trim() || "unknown";

  return {
    deviceHash,
    deviceHashShort: deviceHash.slice(0, 12),
    ipSubnetHash,
    ipSubnetShort: ipSubnetHash.slice(0, 12),
    hasCookieHeader: cookieStatus.present,
    hasValidCookie: cookieStatus.present && cookieStatus.valid && cookieStatus.matchesDevice,
    cookieTampered: cookieStatus.tampered,
    isSecure: isSecureRequest(req),
    clientIpForTurnstile: isLocalIp(rawIp) ? undefined : rawIp,
    country,
    asn,
  };
}
