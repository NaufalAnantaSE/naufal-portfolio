import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

import { fetchQueryEmbedding } from "./embeddings";
import type {
  RagChunk,
  RagIndexManifest,
  RagSearchMode,
  RagSearchOptions,
  RagSearchResult,
} from "./types";

interface RagWasmExports {
  memory: WebAssembly.Memory;
  alloc: (len: number) => number;
  dealloc: (ptr: number, len: number) => void;
  load_index: (ptr: number, len: number) => number;
  search_json: (reqPtr: number, reqLen: number) => bigint;
}

interface WasmSearchResponse {
  ok: boolean;
  mode: RagSearchMode;
  total_chunks: number;
  results: RagChunk[];
  error?: string;
}

interface LoadedRagEngine {
  exports: RagWasmExports;
  manifest: RagIndexManifest;
}

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder("utf-8");
const SHIFT_32 = BigInt(32);
const MASK_32 = BigInt(0xffffffff);

let enginePromise: Promise<LoadedRagEngine> | null = null;

function resolveRagAssetPath(filename: string): string {
  const fromCwd = path.join(process.cwd(), "src", "lib", "rag", filename);
  if (fs.existsSync(fromCwd)) {
    return fromCwd;
  }
  try {
    const localDir = path.dirname(fileURLToPath(import.meta.url));
    const fromModule = path.join(localDir, filename);
    if (fs.existsSync(fromModule)) {
      return fromModule;
    }
  } catch {
    // Fall through to cwd path for clear error message.
  }
  return fromCwd;
}

function assertWasmExports(raw: WebAssembly.Exports): RagWasmExports {
  const memory = raw.memory;
  const alloc = raw.alloc;
  const dealloc = raw.dealloc;
  const loadIndex = raw.load_index;
  const searchJson = raw.search_json;

  if (!(memory instanceof WebAssembly.Memory)) {
    throw new Error("rag_core.wasm is missing exported WebAssembly.Memory");
  }
  if (
    typeof alloc !== "function" ||
    typeof dealloc !== "function" ||
    typeof loadIndex !== "function" ||
    typeof searchJson !== "function"
  ) {
    throw new Error(
      "rag_core.wasm is missing required C-ABI exports (alloc, dealloc, load_index, search_json)"
    );
  }

  return {
    memory,
    alloc: alloc as (len: number) => number,
    dealloc: dealloc as (ptr: number, len: number) => void,
    load_index: loadIndex as (ptr: number, len: number) => number,
    search_json: searchJson as (reqPtr: number, reqLen: number) => bigint,
  };
}

async function initRagEngine(): Promise<LoadedRagEngine> {
  const wasmPath = resolveRagAssetPath("rag_core.wasm");
  const indexPath = resolveRagAssetPath("knowledge.bin");
  const manifestPath = resolveRagAssetPath("index-manifest.json");

  const wasmBytes = new Uint8Array(fs.readFileSync(wasmPath));
  const indexBytes = new Uint8Array(fs.readFileSync(indexPath));
  const manifest = JSON.parse(
    fs.readFileSync(manifestPath, "utf-8")
  ) as RagIndexManifest;

  const { instance } = await WebAssembly.instantiate(wasmBytes, {});
  const exports = assertWasmExports(instance.exports);

  const idxPtr = exports.alloc(indexBytes.byteLength);
  if (idxPtr === 0) {
    throw new Error("WASM alloc failed while loading knowledge.bin");
  }

  try {
    const view = new Uint8Array(
      exports.memory.buffer,
      idxPtr,
      indexBytes.byteLength
    );
    view.set(indexBytes);
    const loadCode = exports.load_index(idxPtr, indexBytes.byteLength);
    if (loadCode < 0) {
      throw new Error(`WASM load_index failed with error code ${loadCode}`);
    }
  } finally {
    exports.dealloc(idxPtr, indexBytes.byteLength);
  }

  return { exports, manifest };
}

async function getRagEngine(): Promise<LoadedRagEngine> {
  if (!enginePromise) {
    enginePromise = initRagEngine().catch((err: unknown) => {
      enginePromise = null;
      throw err;
    });
  }
  return enginePromise;
}

export async function getRagManifest(): Promise<RagIndexManifest> {
  const engine = await getRagEngine();
  return engine.manifest;
}

export function resetRagEngineForTests(): void {
  enginePromise = null;
}

export async function searchKnowledge(
  query: string,
  options: RagSearchOptions = {}
): Promise<RagSearchResult> {
  const engine = await getRagEngine();
  const topK = options.topK ?? 5;
  const maxPerDoc = options.maxPerDoc ?? 2;

  let queryEmbedding: number[] = [];
  if (options.queryEmbedding === null) {
    queryEmbedding = [];
  } else if (Array.isArray(options.queryEmbedding)) {
    queryEmbedding = options.queryEmbedding;
  } else if (
    engine.manifest.mode === "hybrid" &&
    engine.manifest.embeddingDim > 0
  ) {
    const fetched = await fetchQueryEmbedding(query);
    queryEmbedding = fetched ?? [];
  }

  const reqPayload = JSON.stringify({
    query,
    top_k: topK,
    max_per_doc: maxPerDoc,
    query_embedding: queryEmbedding,
  });
  const reqBytes = TEXT_ENCODER.encode(reqPayload);

  const t0 = performance.now();
  const { exports } = engine;
  const reqPtr = exports.alloc(reqBytes.byteLength);
  if (reqPtr === 0) {
    throw new Error("WASM alloc failed for search request buffer");
  }

  let packed: bigint;
  try {
    const reqView = new Uint8Array(
      exports.memory.buffer,
      reqPtr,
      reqBytes.byteLength
    );
    reqView.set(reqBytes);
    packed = exports.search_json(reqPtr, reqBytes.byteLength);
  } finally {
    exports.dealloc(reqPtr, reqBytes.byteLength);
  }

  const unsignedPacked = BigInt.asUintN(64, packed);
  const outPtr = Number((unsignedPacked >> SHIFT_32) & MASK_32);
  const outLen = Number(unsignedPacked & MASK_32);

  if (outPtr === 0 || outLen === 0) {
    throw new Error("WASM search_json returned an empty response pointer");
  }

  let rawResponseText: string;
  try {
    const outView = new Uint8Array(exports.memory.buffer, outPtr, outLen);
    rawResponseText = TEXT_DECODER.decode(outView);
  } finally {
    exports.dealloc(outPtr, outLen);
  }

  const parsed = JSON.parse(rawResponseText) as WasmSearchResponse;
  const retrievalMs = Number((performance.now() - t0).toFixed(3));

  if (!parsed.ok) {
    throw new Error(parsed.error ?? "WASM RAG search failed");
  }

  return {
    chunks: parsed.results,
    retrievalMs,
    mode: parsed.mode,
    totalChunks: parsed.total_chunks,
    manifest: engine.manifest,
  };
}
