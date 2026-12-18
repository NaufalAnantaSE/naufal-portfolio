---
id: "project-qris-emvco"
title: "Dynamic QRIS EMVCo Payment Gateway (CRC16-CCITT & TLV)"
category: "project"
tags: ["qris", "emvco", "tlv", "crc16", "nodejs", "express", "vue3", "vite", "openapi", "docker", "payments", "indonesia"]
source_label: "Dynamic QRIS Gateway · GitHub"
source_url: "https://github.com/NaufalAnantaSE/dynamic-qirs-generator"
updated_at: "2026-12-18"
visibility: "public"
priority: 1.2
---

# Dynamic QRIS EMVCo Payment Gateway

## System Overview & Explicit Architectural Boundary

The **Dynamic QRIS EMVCo Payment Gateway** (**Public Repo:** https://github.com/NaufalAnantaSE/dynamic-qirs-generator) is a stateless, **generate-only** Indonesian payment converter that transforms any static merchant QRIS payload (such as DANA Bisnis or bank/e-money QRIS) into an exact-amount **dynamic QRIS (QRIS dinamis)** code compatible with Indonesian mobile banking and digital payment apps.

Secara arsitektur (konteks bahasa Indonesia): layanan ini sengaja dirancang **stateless & generate-only** tanpa membutuhkan sesi login portal merchant ataupun scraping mutasi tidak resmi. Kasir cukup mengonfirmasi status pembayaran secara independen atau menghubungkan verifikator resmi terpisah, sehingga sistem tetap aman, stabil, dan patuh pada spesifikasi wire-level EMVCo.

### Technical Components
- **Zero-Dependency EMVCo Protocol Core (`src/qris.js`):**
  - Normalizes pasted QRIS payloads (strips `\r\n\t` while preserving intentional spaces inside merchant name/city tags `59` and `60`).
  - Parses EMVCo Merchant-Presented QR **Tag-Length-Value (TLV)** frames while preserving nested merchant account templates (`Tags 26–51`, `62`) verbatim.
  - Strips existing Tag `63` (CRC), switches **Tag `01` Point of Initiation Method** from `11` (static) to `12` (dynamic), injects or idempotently replaces **Tag `54` Transaction Amount** immediately prior to Tag `58` (Country Code `ID`, supporting integer rupiah and 2-decimal fractional values), and recalculates **Tag `63` CRC16-CCITT** (`poly 0x1021`, `init 0xFFFF`) over `payload + "6304"` with self-verification (`verifyCrc`) prior to returning.
- **Express REST API & Ephemeral QR Hosting (`Express 4.21` + `qrcode`):**
  - `POST /create-qris` (`X-API-Key` header authentication, `32kb` JSON body cap): Validates input, converts static QRIS to dynamic QRIS, verifies CRC16 integrity, creates a short-lived in-memory TTL session (`QR_TTL_MINUTES`), and returns `qris_string`, HTML checkout link (`/qr/:id`), and raw PNG stream (`/qr/:id.png`).
  - `GET /qr/:id` & `GET /qr/:id.png`: Serves `Cache-Control: no-store` customer checkout card or `320px` PNG (`errorCorrectionLevel: "M"`).
  - `GET /api/inspect-static` & `GET /api/health`: TLV field inspector (`poi_method`, `merchant_name`, `merchant_city`, `currency`, `amount`, `country`, `crc_ok`) and readiness probe.
  - Machine-readable **OpenAPI 3.0** specification exposed at `/openapi.json`.
- **Cashier Dashboard (`Vue 3.5` + `Vue Router 4.5` + `Vite 6`):**
  - Interactive browser cashier UI at `/` and live API integration reference at `/docs`, built into `/public` and served directly by Express in a Dockerized deployment.
- **Offline Unit Verification:** Zero-network unit test suite (`node src/qris.test.js`) verifying TLV parsing, Tag `01`/`54` mutation, fractional amounts, idempotent re-injection, and CRC16-CCITT checksums.

## Curated Code Highlights

### 1. EMVCo CRC16-CCITT (`0x1021`) & TLV Wire Parser (`src/qris.js`)

```js
/** CRC16-CCITT (poly 0x1021, init 0xFFFF) — standard for Indonesian QRIS */
function crc16Ccitt(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xffff;
      else crc = (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function parseTlv(data) {
  const fields = [];
  let i = 0;
  while (i + 4 <= data.length) {
    const tag = data.slice(i, i + 2);
    const len = parseInt(data.slice(i + 2, i + 4), 10);
    if (Number.isNaN(len) || i + 4 + len > data.length) {
      throw new Error(`Invalid TLV near index ${i} (tag=${tag})`);
    }
    fields.push({ tag, length: len, value: data.slice(i + 4, i + 4 + len) });
    i += 4 + len;
  }
  if (i !== data.length) throw new Error("Trailing garbage after TLV parse");
  return fields;
}

function withCrc(payloadWithoutCrc) {
  const crc = crc16Ccitt(`${payloadWithoutCrc}6304`);
  return `${payloadWithoutCrc}6304${crc}`;
}
```

### 2. Tag 01 / Tag 54 / Tag 63 Dynamic QRIS Builder (`src/qris.js`)

```js
function makeDynamicQris(staticQris, amount) {
  const cleaned = normalizeQris(staticQris);
  if (!cleaned.startsWith("000201")) {
    throw new Error("QRIS must start with 000201 (EMVCo payload format)");
  }
  const amountStr = formatAmount(amount);
  const fields = parseTlv(stripCrc(cleaned));
  const byTag = new Map(fields.map((f) => [f.tag, f]));

  // Point of Initiation Method: 11 (static) -> 12 (dynamic)
  if (byTag.has("01")) {
    byTag.get("01").value = "12";
    byTag.get("01").length = 2;
  } else {
    fields.splice(1, 0, { tag: "01", length: 2, value: "12" });
  }

  // Inject or idempotently replace Tag 54 Transaction Amount prior to Tag 58
  if (byTag.has("54")) {
    byTag.get("54").value = amountStr;
    byTag.get("54").length = amountStr.length;
  } else {
    const idx58 = fields.findIndex((f) => f.tag === "58");
    const entry = { tag: "54", length: amountStr.length, value: amountStr };
    if (idx58 >= 0) fields.splice(idx58, 0, entry);
    else fields.push(entry);
  }
  return withCrc(buildTlv(fields));
}
```

### 3. Ephemeral In-Memory TTL Session Store (`src/store.js`)

```js
const sessions = new Map(); // id -> { qris, amount, createdAt, expiresAt }

function createSession({ qris, amount, ttlMs }) {
  const id = crypto.randomBytes(4).toString("hex");
  const createdAt = Date.now();
  const expiresAt = createdAt + ttlMs;
  sessions.set(id, { qris, amount, createdAt, expiresAt });
  return { id, createdAt, expiresAt };
}

function getSession(id) {
  const s = sessions.get(id);
  if (!s) return null;
  if (Date.now() > s.expiresAt) {
    sessions.delete(id);
    return null;
  }
  return s;
}

setInterval(purgeExpired, 5 * 60 * 1000).unref();
```
