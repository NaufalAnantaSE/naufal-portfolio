export type RagSearchMode = "hybrid" | "bm25";

export interface RagChunk {
  chunk_id: string;
  doc_id: string;
  title: string;
  category: string;
  source_label: string;
  source_url: string;
  section_heading: string;
  content: string;
  tags: string[];
  priority: number;
  score: number;
  bm25_score: number;
  dense_score: number;
}

export interface RagManifestDocument {
  id: string;
  title: string;
  category: string;
  sourceLabel: string;
  sourceUrl: string;
  updatedAt: string;
  priority: number;
  chunkCount: number;
}

export interface RagIndexManifest {
  formatVersion: number;
  magic: string;
  builtAt: string;
  mode: RagSearchMode;
  embeddingModel: string | null;
  embeddingDim: number;
  docCount: number;
  chunkCount: number;
  vocabSize: number;
  avgDocLen: number;
  indexSizeBytes: number;
  documents: RagManifestDocument[];
}

export interface RagSearchOptions {
  topK?: number;
  maxPerDoc?: number;
  /**
   * - `undefined`: auto-fetch Gemini query embedding when the loaded index has dense vectors
   *   and `GEMINI_API_KEY` is configured (gracefully falling back to pure Rust BM25 on error).
   * - `null` or `[]`: explicitly force pure Rust BM25 retrieval without calling Gemini.
   * - `number[]`: pass a precomputed query embedding vector directly to WASM.
   */
  queryEmbedding?: number[] | null;
}

export interface RagSearchResult {
  chunks: RagChunk[];
  retrievalMs: number;
  mode: RagSearchMode;
  totalChunks: number;
  manifest: RagIndexManifest;
}
