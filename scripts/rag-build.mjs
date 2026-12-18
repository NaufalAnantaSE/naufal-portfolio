#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const RAG_ENGINE_DIR = path.join(REPO_ROOT, "rag-engine");
const RAG_OUTPUT_DIR = path.join(REPO_ROOT, "src", "lib", "rag");

// Auto-load .env.local when present so `npm run rag:build` picks up GEMINI_API_KEY seamlessly
const envLocalPath = path.join(REPO_ROOT, ".env.local");
if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(envLocalPath);
  } catch {
    // Ignore malformed optional local env file; shell env still applies
  }
}

function runStep(label, command, args, cwd) {
  console.log(`\n==> ${label}`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) {
    console.error(`[rag:build] Failed to spawn '${command}': ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`[rag:build] Step failed (${label}) with exit code ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

const forceBm25Only = process.argv.includes("--bm25-only");
const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());

// 1. Zero-tolerance knowledge secret/PII/policy audit
runStep(
  "Step 1/5: Knowledge Secret & Privacy Audit",
  process.execPath,
  [path.join(REPO_ROOT, "scripts", "audit-knowledge-secrets.mjs")],
  REPO_ROOT
);

// 2. Rust workspace unit tests
runStep(
  "Step 2/5: Rust Workspace Unit Tests (cargo test --workspace)",
  "cargo",
  ["test", "--workspace"],
  RAG_ENGINE_DIR
);

// 3. Compile pure-Rust rag-core to wasm32-unknown-unknown release artifact
runStep(
  "Step 3/5: Compile rag_core.wasm (wasm32-unknown-unknown --release)",
  "cargo",
  [
    "build",
    "--release",
    "--package",
    "rag-core",
    "--target",
    "wasm32-unknown-unknown",
  ],
  RAG_ENGINE_DIR
);

const wasmSrc = path.join(
  RAG_ENGINE_DIR,
  "target",
  "wasm32-unknown-unknown",
  "release",
  "rag_core.wasm"
);
const wasmDest = path.join(RAG_OUTPUT_DIR, "rag_core.wasm");
fs.mkdirSync(RAG_OUTPUT_DIR, { recursive: true });
fs.copyFileSync(wasmSrc, wasmDest);
const wasmSizeKb = (fs.statSync(wasmDest).size / 1024).toFixed(1);
console.log(`[rag:build] Copied ${path.relative(REPO_ROOT, wasmDest)} (${wasmSizeKb} KB)`);

// 4. Build KBRAG001 binary knowledge index + manifest
const indexerArgs = [
  "run",
  "--release",
  "--package",
  "rag-indexer",
  "--",
  "--input",
  path.join(REPO_ROOT, "knowledge"),
  "--output",
  path.join(RAG_OUTPUT_DIR, "knowledge.bin"),
  "--manifest",
  path.join(RAG_OUTPUT_DIR, "index-manifest.json"),
];
if (forceBm25Only || !hasGeminiKey) {
  indexerArgs.push("--bm25-only");
}

runStep(
  `Step 4/5: Index Knowledge Base (${forceBm25Only || !hasGeminiKey ? "BM25-only" : "Hybrid BM25 + Gemini Int8"})`,
  "cargo",
  indexerArgs,
  RAG_ENGINE_DIR
);

// 5. Evaluate live WASM retrieval recall, latency, and artifact size budgets
const localTsx = path.join(REPO_ROOT, "node_modules", ".bin", "tsx");
if (fs.existsSync(localTsx)) {
  runStep(
    "Step 5/5: Live WASM Retrieval Evaluation (eval-rag.ts)",
    localTsx,
    [path.join(REPO_ROOT, "scripts", "eval-rag.ts")],
    REPO_ROOT
  );
} else {
  runStep(
    "Step 5/5: Live WASM Retrieval Evaluation (eval-rag.ts)",
    "npx",
    ["tsx", path.join(REPO_ROOT, "scripts", "eval-rag.ts")],
    REPO_ROOT
  );
}

console.log("\n[rag:build] Complete — all Rust tests, WASM build, indexing, and eval gates PASSED.");
