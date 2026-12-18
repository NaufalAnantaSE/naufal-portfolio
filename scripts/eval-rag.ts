import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";

import { searchKnowledge } from "../src/lib/rag/engine";
import type { RagSearchMode } from "../src/lib/rag/types";

interface EvalQuery {
  id: string;
  lang: "en" | "id";
  query: string;
  expected_doc_ids: string[];
}

interface QueryRunRecord {
  id: string;
  lang: string;
  hit: boolean;
  fullCoverage: boolean;
  retrievalMs: number;
  mode: RagSearchMode;
  maxDocDup: number;
  topDocs: string[];
  expected: string[];
}

const REPO_ROOT = process.cwd();
const QUERIES_PATH = path.join(REPO_ROOT, "scripts", "eval-queries.json");
const WASM_PATH = path.join(REPO_ROOT, "src", "lib", "rag", "rag_core.wasm");
const INDEX_PATH = path.join(REPO_ROOT, "src", "lib", "rag", "knowledge.bin");

const MAX_WASM_BYTES = 500 * 1024; // 500 KB
const MAX_INDEX_BYTES = 2 * 1024 * 1024; // 2 MB
const MIN_RECALL_AT_5 = 0.9; // 90%
const MAX_MEDIAN_LATENCY_MS = 2.0; // 2.0 ms
const MAX_CHUNKS_PER_DOC = 2;

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p));
  return sorted[idx];
}

function maxDuplicateDocCount(docIds: string[]): number {
  const counts = new Map<string, number>();
  let max = 0;
  for (const id of docIds) {
    const next = (counts.get(id) ?? 0) + 1;
    counts.set(id, next);
    if (next > max) max = next;
  }
  return max;
}

async function runPass(
  label: string,
  queries: EvalQuery[],
  forceBm25: boolean
): Promise<{
  records: QueryRunRecord[];
  recallAt5: number;
  fullCoverageRate: number;
  medianMs: number;
  p95Ms: number;
  maxDup: number;
  modes: Set<RagSearchMode>;
}> {
  const records: QueryRunRecord[] = [];
  const latencies: number[] = [];
  const modes = new Set<RagSearchMode>();
  let hits = 0;
  let fullHits = 0;
  let maxDup = 0;

  for (const q of queries) {
    const res = await searchKnowledge(q.query, {
      topK: 5,
      maxPerDoc: MAX_CHUNKS_PER_DOC,
      queryEmbedding: forceBm25 ? null : undefined,
    });

    const returnedDocIds = res.chunks.map((c) => c.doc_id);
    const uniqueTopDocs = Array.from(new Set(returnedDocIds));
    const hit = q.expected_doc_ids.some((exp) => returnedDocIds.includes(exp));
    const fullCoverage = q.expected_doc_ids.every((exp) =>
      returnedDocIds.includes(exp)
    );
    const dupCount = maxDuplicateDocCount(returnedDocIds);

    if (hit) hits += 1;
    if (fullCoverage) fullHits += 1;
    if (dupCount > maxDup) maxDup = dupCount;

    latencies.push(res.retrievalMs);
    modes.add(res.mode);
    records.push({
      id: q.id,
      lang: q.lang,
      hit,
      fullCoverage,
      retrievalMs: res.retrievalMs,
      mode: res.mode,
      maxDocDup: dupCount,
      topDocs: uniqueTopDocs.slice(0, 3),
      expected: q.expected_doc_ids,
    });
  }

  const recallAt5 = queries.length > 0 ? hits / queries.length : 0;
  const fullCoverageRate = queries.length > 0 ? fullHits / queries.length : 0;
  const medianMs = percentile(latencies, 0.5);
  const p95Ms = percentile(latencies, 0.95);

  console.log(`\n=== ${label} ===`);
  console.log(
    "ID   | Lang | Hit  | Mode   |  ms   | Top Returned Docs"
  );
  console.log(
    "-----+------+------+--------+-------+------------------------------------------------"
  );
  for (const r of records) {
    const status = r.hit ? "PASS" : "MISS";
    console.log(
      `${r.id.padEnd(4)} | ${r.lang.padEnd(4)} | ${status} | ${r.mode.padEnd(6)} | ${r.retrievalMs
        .toFixed(2)
        .padStart(5)} | ${r.topDocs.join(", ")}`
    );
    if (!r.hit) {
      console.log(`     -> expected one of: ${r.expected.join(", ")}`);
    }
  }

  return {
    records,
    recallAt5,
    fullCoverageRate,
    medianMs,
    p95Ms,
    maxDup,
    modes,
  };
}

async function main(): Promise<void> {
  if (!fs.existsSync(WASM_PATH)) {
    throw new Error(`Missing WASM artifact: ${WASM_PATH}`);
  }
  if (!fs.existsSync(INDEX_PATH)) {
    throw new Error(`Missing binary index artifact: ${INDEX_PATH}`);
  }

  const wasmBytes = fs.statSync(WASM_PATH).size;
  const indexBytes = fs.statSync(INDEX_PATH).size;
  const queries = JSON.parse(
    fs.readFileSync(QUERIES_PATH, "utf-8")
  ) as EvalQuery[];

  // Cold start warm-up (loads WASM + knowledge.bin once into singleton)
  const coldStart = performance.now();
  const warmup = await searchKnowledge("Naufal Ananta IEEE 11804203", {
    topK: 5,
    queryEmbedding: null,
  });
  const coldMs = performance.now() - coldStart;

  console.log(
    `[eval-rag] Loaded WASM (${(wasmBytes / 1024).toFixed(1)} KB) + knowledge.bin (${(
      indexBytes / 1024
    ).toFixed(1)} KB) — ${warmup.manifest.docCount} docs, ${warmup.manifest.chunkCount} chunks, ${
      warmup.manifest.vocabSize
    } vocab terms, indexMode=${warmup.manifest.mode}, coldStart=${coldMs.toFixed(2)} ms`
  );

  const defaultPass = await runPass(
    "Pass 1: Default Mode (Hybrid if vectors + GEMINI_API_KEY, else BM25)",
    queries,
    false
  );
  const bm25Pass = await runPass(
    "Pass 2: Explicit Pure-BM25 Fallback (queryEmbedding: null)",
    queries,
    true
  );

  const gates = [
    {
      name: "rag_core.wasm < 500 KB",
      pass: wasmBytes < MAX_WASM_BYTES,
      detail: `${(wasmBytes / 1024).toFixed(1)} KB`,
    },
    {
      name: "knowledge.bin < 2 MB",
      pass: indexBytes < MAX_INDEX_BYTES,
      detail: `${(indexBytes / 1024).toFixed(1)} KB`,
    },
    {
      name: "Default Recall@5 >= 90%",
      pass: defaultPass.recallAt5 >= MIN_RECALL_AT_5,
      detail: `${(defaultPass.recallAt5 * 100).toFixed(1)}% (all-expected coverage ${(
        defaultPass.fullCoverageRate * 100
      ).toFixed(1)}%)`,
    },
    {
      name: "BM25 Fallback Recall@5 >= 90%",
      pass: bm25Pass.recallAt5 >= MIN_RECALL_AT_5,
      detail: `${(bm25Pass.recallAt5 * 100).toFixed(1)}% (all-expected coverage ${(
        bm25Pass.fullCoverageRate * 100
      ).toFixed(1)}%)`,
    },
    {
      name: "BM25 Fallback Mode Strictly 'bm25'",
      pass: bm25Pass.modes.size === 1 && bm25Pass.modes.has("bm25"),
      detail: Array.from(bm25Pass.modes).join(", "),
    },
    {
      name: "Default Median Latency < 2.0 ms",
      pass: defaultPass.medianMs < MAX_MEDIAN_LATENCY_MS,
      detail: `p50=${defaultPass.medianMs.toFixed(3)} ms, p95=${defaultPass.p95Ms.toFixed(3)} ms`,
    },
    {
      name: "BM25 Median Latency < 2.0 ms",
      pass: bm25Pass.medianMs < MAX_MEDIAN_LATENCY_MS,
      detail: `p50=${bm25Pass.medianMs.toFixed(3)} ms, p95=${bm25Pass.p95Ms.toFixed(3)} ms`,
    },
    {
      name: "Diversity Cap <= 2 Chunks / doc_id",
      pass:
        defaultPass.maxDup <= MAX_CHUNKS_PER_DOC &&
        bm25Pass.maxDup <= MAX_CHUNKS_PER_DOC,
      detail: `maxDefault=${defaultPass.maxDup}, maxBm25=${bm25Pass.maxDup}`,
    },
  ];

  console.log("\n=== Gate Summary ===");
  let allPassed = true;
  for (const g of gates) {
    console.log(`[${g.pass ? "PASS" : "FAIL"}] ${g.name.padEnd(36)} -> ${g.detail}`);
    if (!g.pass) allPassed = false;
  }

  if (!allPassed) {
    console.error("\n[eval-rag] One or more evaluation gates FAILED.");
    process.exit(1);
  }

  console.log("\n[eval-rag] All evaluation gates PASSED.");
}

main().catch((err: unknown) => {
  console.error("[eval-rag] Fatal error:", err);
  process.exit(1);
});
