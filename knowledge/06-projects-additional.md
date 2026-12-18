---
id: "projects-additional-systems"
title: "Additional Engineering Systems: Twilight Forge Portfolio, BLACKBOX Coding Game & Hanggar System"
category: "architecture"
tags: ["nextjs", "threejs", "rust", "wasm", "rag", "react", "pyodide", "sqlite", "prisma", "postgresql", "server-actions", "portfolio"]
source_label: "GitHub Portfolio & Secondary Systems"
source_url: "https://github.com/NaufalAnantaSE/naufal-portfolio"
updated_at: "2026-12-18"
visibility: "public"
priority: 1.0
---

# Additional Formal Software Engineering Systems

Alongside Naufal's three flagship CV systems (Londri POS, IEEE `#11804203` REST vs gRPC Benchmark, and Dynamic QRIS EMVCo Gateway), three verified secondary engineering projects demonstrate breadth across WebGL/Next.js architecture, Rust/WebAssembly RAG retrieval, deterministic client-side sandboxes, and full-stack operational data systems.

## 1. `naufal-portfolio` — Twilight Forge Portfolio & "Forge Terminal" Rust/WASM RAG

- **Live URL:** https://www.naufalananta.software · **Public Repo:** https://github.com/NaufalAnantaSE/naufal-portfolio
- **Core Stack:** `Next.js 16.2.10` (App Router, Turbopack), `React 19.2.4`, `TypeScript 5`, `Tailwind CSS 4`, `Lenis 1.3`, `GSAP 3.15`, `Framer Motion 12`, `Three.js` / `@react-three/fiber v9` / `@react-three/drei v10`, `Lucide React`, **Rust + WebAssembly (`wasm32-unknown-unknown`)**, Google Gemini API, Upstash Redis, and Cloudflare Turnstile.
- **Dual-Experience Shell & Visual Engineering:**
  - Defaults to SSR-friendly `"editorial"` scrollytelling mode featuring a zero-WebGL HiDPI 2D `<canvas>` Forged Katana sequence (`KATANA.SEQ 000 / 120`), *Twilight Forge* obsidian design system (`#050506`, `#EA580C`, `#FACC15`, `Space Grotesk` / `Plus Jakarta Sans` / `IBM Plex Mono`), custom SVG engineering diagrams, and Schema.org `@graph` JSON-LD (`Person`, `WebSite`, `ScholarlyArticle`).
  - Lazy-loads an opt-in `"3d"` interactive **GT-R R34 Circuit** (`next/dynamic` with `ssr: false`, 120Hz fixed-timestep accumulator, drift-exit boost, 900-quad single-draw-call ribbon skidmarks) so heavy WebGL bundles never block initial recruiter page load.
- **"Forge Terminal" Rust + WebAssembly Hybrid RAG Architecture:**
  - Runs an offline Rust CLI indexer (`rag-indexer`) producing an Int8-quantized binary hybrid index (`knowledge.bin`, BM25 inverted index + 768-dim `gemini-embedding-001` vectors) loaded inside a pure-Rust `cdylib` WASM module (`rag_core.wasm`) on Next.js Node.js Route Handlers via `fs.readFileSync` + `WebAssembly.instantiate()`.
  - Merges BM25 lexical scores and dequantized Dense Cosine Similarity via **Reciprocal Rank Fusion (`k=60`)** in sub-2ms with automatic zero-failure degradation to pure Rust BM25 if embedding latency spikes.
  - Hardened with a **5-layer security shield**: non-WebGL device fingerprinting (zero extra WebGL contexts), `HttpOnly` HMAC session cookies, Cloudflare Turnstile, Upstash Redis progressive risk scoring + corporate-NAT-safe `/24` subnet caps, plus Pre-LLM prompt-injection and Post-LLM output sanitization firewalls.

### Curated Highlight — Code-Split Dual Shell & Reactive WebGL Detection (`PortfolioShell.tsx` & `src/lib/webgl.ts`)

```tsx
const LazyWorldExperience = dynamic(
  () => import("@/components/three/WorldExperience").then((mod) => mod.WorldExperience),
  { ssr: false, loading: () => <WorldLoadingShell /> }
);
```

```ts
export function useWebGLSupport(): boolean {
  return useSyncExternalStore(subscribe, checkWebGL, () => false);
}
```

## 2. `coding-the-game` — "BLACKBOX: The Meridian Breach" (Deterministic Forensic Coding Game)

- **Public Repo:** https://github.com/NaufalAnantaSE/coding-the-game
- **Stack:** `React 19`, `Vite 6.2`, `TypeScript 5.7`, `Monaco Editor`, `Pyodide` (Python WebAssembly), `sql.js` (SQLite WebAssembly), `Zod 3.24`, `Zustand 5`, `Vitest 3`.
- **Architecture & Sandbox Security:**
  - **100% Deterministic Client-Side Execution:** Players solve 7 progressive forensic investigation levels (`Log Forensics`, `Payload Decoder`, `Database Trace`, `SHA-256 Signature Drift`, `XOR Binary Cipher`, `Pointer Trace`, `Final Reconstruction`) by writing real JavaScript, Python, and SQL — with zero runtime LLM calls and zero backend execution.
  - **Isolated Multi-Language Runtimes:** `jsRunner.ts` shadows sensitive browser globals (`window`, `document`, `localStorage`, `fetch`, `WebSocket`, etc.) to `undefined` with deep-cloned inputs and `Promise.race` timeouts; `pythonRunner.ts` lazy-loads Pyodide WASM with explicit `PyProxy.destroy()` cleanup; `sqlRunner.ts` spins up a fresh ephemeral `sql.js` in-memory SQLite WASM instance per execution behind a strict read-only keyword firewall (`SELECT`/`WITH` only).
  - **Verification:** `7/7` Zod level schema validations, `13/13` Vitest unit/security suites (`sandboxSecurity`, `multiRunner`, `levelSchema`, `persistence`), and automated runtime-safety static checks pass cleanly.

### Curated Highlight — Read-Only SQLite WASM Sandbox Firewall (`src/runners/sql/sqlRunner.ts`)

```ts
const forbiddenKeywords = [
  /\bINSERT\b/i, /\bUPDATE\b/i, /\bDELETE\b/i, /\bDROP\b/i, /\bALTER\b/i,
  /\bCREATE\b/i, /\bATTACH\b/i, /\bDETACH\b/i, /\bPRAGMA\b/i, /\bVACUUM\b/i,
];
for (const pat of forbiddenKeywords) {
  if (pat.test(trimmed)) {
    return {
      requestId: req.requestId, ok: false, stdout: "",
      stderr: "Only read-only queries (SELECT / WITH) are permitted in forensic audit.",
      durationMs: Math.round(performance.now() - start), timedOut: false,
      runtimeError: "REQUEST_DENIED: Database mutation operations are prohibited.",
    };
  }
}
const initSqlJs = (await import("sql.js")).default;
const SQL = await initSqlJs();
const db = new SQL.Database(); // ephemeral in-memory DB per run
```

## 3. `Sistem-Pendataan-Keluar-Masuk-Hanggar` — Hanggar Aircraft Movement System

- **Public Repo:** https://github.com/NaufalAnantaSE/Sistem-Pendataan-Keluar-Masuk-Hanggar
- **Stack:** `Next.js 16.2.6` (App Router + Server Actions), `React 19.2.4`, `TypeScript 5`, `Prisma 5.22`, `PostgreSQL`, `NextAuth v4` (`bcryptjs`), `Zod 3.24`, `Tailwind CSS 4`, `Radix UI`, `googleapis` (Google Sheets API v4), `xlsx`.
- **Operational Architecture (Sistem Pendataan Hanggar Pesawat):**
  - **PostgreSQL Source of Truth:** Indexed `AircraftMovement` Prisma schema with 4 B-tree indexes (`registration`, `aircraftType`, `amcOfficer`, `logDate`) enabling fast monthly filtering, live search, and authenticated `.xlsx` workbook exports (`app/api/export/route.ts`).
  - **Fault-Tolerant Reporting Sync:** Authenticated Zod-validated Server Actions (`actions/movements.ts`) normalize aircraft registrations to uppercase, commit durably to PostgreSQL first, and run Google Sheets API v4 row append as a **non-blocking reporting sync** so operational hangar records are never lost if external spreadsheet APIs experience transient failures.

### Curated Highlight — DB-First Server Action with Graceful Sheets Sync (`actions/movements.ts`)

```ts
export async function createMovement(_prevState: MovementActionState, formData: FormData) {
  const session = await auth();
  if (!session?.user) return { error: "Unauthorized." };

  const parsed = movementSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const movement = await prisma.aircraftMovement.create({
    data: {
      ...parsed.data,
      registration: parsed.data.registration.toUpperCase(),
      logDate: new Date(parsed.data.logDate),
      entryDate: new Date(parsed.data.entryDate),
      exitDate: new Date(parsed.data.exitDate),
    },
  });

  let warning: string | undefined;
  try { await appendMovementRow(movement); }
  catch { warning = "Saved to PostgreSQL; Google Sheets reporting sync failed."; }

  revalidatePath("/dashboard");
  return { success: true, warning };
}
```
