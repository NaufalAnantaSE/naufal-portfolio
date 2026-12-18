const SHA256_H = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
] as const;

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
] as const;

type OfflineAudioCtor = new (
  numberOfChannels: number,
  length: number,
  sampleRate: number
) => OfflineAudioContext;

type AudioCtor = new () => AudioContext;

interface WindowWithAudio extends Window {
  OfflineAudioContext?: OfflineAudioCtor;
  AudioContext?: AudioCtor;
  webkitOfflineAudioContext?: OfflineAudioCtor;
  webkitAudioContext?: AudioCtor;
}

let cachedFingerprintPromise: Promise<string> | null = null;

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

function utf8ToBytes(input: string): Uint8Array<ArrayBuffer> {
  if (typeof TextEncoder !== "undefined") {
    const encoded = new TextEncoder().encode(input);
    const out = new Uint8Array(new ArrayBuffer(encoded.byteLength));
    out.set(encoded);
    return out;
  }

  const bytes: number[] = [];
  for (let i = 0; i < input.length; i += 1) {
    let code = input.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
      const next = input.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i += 1;
        bytes.push(
          0xf0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3f),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      }
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }

  const out = new Uint8Array(new ArrayBuffer(bytes.length));
  out.set(bytes);
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

/**
 * Deterministic FIPS 180-4 SHA-256 fallback for insecure contexts where
 * `crypto.subtle` is unavailable (e.g., plain HTTP LAN testing).
 */
function sha256PureJs(bytes: Uint8Array): string {
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0: number = SHA256_H[0];
  let h1: number = SHA256_H[1];
  let h2: number = SHA256_H[2];
  let h3: number = SHA256_H[3];
  let h4: number = SHA256_H[4];
  let h5: number = SHA256_H[5];
  let h6: number = SHA256_H[6];
  let h7: number = SHA256_H[7];

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((word) => (word >>> 0).toString(16).padStart(8, "0"))
    .join("");
}

async function sha256Hex(payload: string): Promise<string> {
  const bytes = utf8ToBytes(payload);
  if (typeof crypto !== "undefined" && crypto.subtle?.digest) {
    try {
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      return bytesToHex(new Uint8Array(digest));
    } catch {
      // Fall through to deterministic pure-JS SHA-256 implementation
    }
  }
  return sha256PureJs(bytes);
}

/**
 * Strictly 2D canvas rendering probe (never allocates any 3D GPU context).
 */
function collectCanvas2dSignal(): string {
  try {
    if (typeof document === "undefined") return "no-doc";
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 60;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "no-2d";

    ctx.fillStyle = "#050506";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, "#c2410c");
    grad.addColorStop(0.5, "#ea580c");
    grad.addColorStop(1, "#facc15");
    ctx.fillStyle = grad;
    ctx.fillRect(10, 8, 120, 12);

    ctx.beginPath();
    ctx.arc(196, 30, 18, 0, Math.PI * 1.65);
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textBaseline = "alphabetic";
    ctx.font = '14px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = "#f5f5f7";
    ctx.fillText("FORGE.TTY // 0123456789", 10, 38);

    ctx.font = "11px sans-serif";
    ctx.fillStyle = "rgba(250, 204, 21, 0.85)";
    ctx.fillText("NaufalAnanta-RAG-v1", 10, 52);

    return canvas.toDataURL("image/png");
  } catch {
    return "canvas-err";
  }
}

/**
 * Passive audio hardware metadata probe (zero audible output, zero autoplay warnings).
 */
function collectAudioSignal(): string {
  try {
    if (typeof window === "undefined") return "no-win";
    const win = window as WindowWithAudio;
    const OfflineCtor = win.OfflineAudioContext ?? win.webkitOfflineAudioContext;
    if (OfflineCtor) {
      const offline = new OfflineCtor(1, 1024, 44100);
      return `offline:${offline.sampleRate}:${offline.destination.maxChannelCount}:${offline.destination.channelCount}:${offline.destination.channelCountMode}`;
    }

    const AudioApiCtor = win.AudioContext ?? win.webkitAudioContext;
    if (AudioApiCtor) {
      const ctx = new AudioApiCtor();
      const signature = `live:${ctx.sampleRate}:${ctx.destination.maxChannelCount}:${ctx.destination.channelCount}`;
      void ctx.close().catch(() => undefined);
      return signature;
    }

    return "no-audio";
  } catch {
    return "audio-err";
  }
}

function collectClientSignals(): string {
  const parts: string[] = ["forge-fp-v1"];

  try {
    parts.push(`c2d=${collectCanvas2dSignal()}`);
  } catch {
    parts.push("c2d=err");
  }

  try {
    parts.push(`aud=${collectAudioSignal()}`);
  } catch {
    parts.push("aud=err");
  }

  try {
    parts.push(`cores=${typeof navigator !== "undefined" ? String(navigator.hardwareConcurrency ?? "na") : "na"}`);
  } catch {
    parts.push("cores=err");
  }

  try {
    parts.push(`lang=${typeof navigator !== "undefined" ? (navigator.language || "na") : "na"}`);
  } catch {
    parts.push("lang=err");
  }

  try {
    if (typeof screen !== "undefined") {
      parts.push(`scr=${screen.width}x${screen.height}x${screen.colorDepth}`);
    } else {
      parts.push("scr=na");
    }
  } catch {
    parts.push("scr=err");
  }

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "na";
    parts.push(`tz=${tz}`);
  } catch {
    parts.push("tz=err");
  }

  try {
    parts.push(`plat=${typeof navigator !== "undefined" ? (navigator.platform || "na") : "na"}`);
  } catch {
    parts.push("plat=err");
  }

  return parts.join("|");
}

/**
 * Lazily computes and memoizes a deterministic 64-char lowercase hex SHA-256
 * device fingerprint using strictly non-3D browser signals.
 */
export function getClientFingerprint(): Promise<string> {
  if (typeof window === "undefined") {
    return sha256Hex("forge-fp-v1|ssr");
  }
  if (!cachedFingerprintPromise) {
    cachedFingerprintPromise = sha256Hex(collectClientSignals());
  }
  return cachedFingerprintPromise;
}
