use std::cmp::Ordering;
use std::collections::HashMap;

use serde::{Deserialize, Serialize};

use crate::format::RagIndex;
use crate::tokenizer::tokenize_query_weighted;

const BM25_K1: f32 = 1.5;
const BM25_B: f32 = 0.75;
const RRF_K: f32 = 60.0;
const MIN_DENSE_SCORE: f32 = 0.15;
const DENSE_CANDIDATE_LIMIT: usize = 32;

fn default_top_k() -> usize {
    5
}

fn default_max_per_doc() -> usize {
    2
}

#[derive(Debug, Clone, Deserialize)]
pub struct SearchRequest {
    pub query: String,
    #[serde(default = "default_top_k")]
    pub top_k: usize,
    #[serde(default)]
    pub query_embedding: Vec<f32>,
    #[serde(default = "default_max_per_doc")]
    pub max_per_doc: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchHit {
    pub chunk_id: String,
    pub doc_id: String,
    pub title: String,
    pub category: String,
    pub source_label: String,
    pub source_url: String,
    pub section_heading: String,
    pub content: String,
    pub tags: Vec<String>,
    pub priority: f32,
    pub score: f32,
    pub bm25_score: f32,
    pub dense_score: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResponse {
    pub ok: bool,
    pub mode: String,
    pub total_chunks: usize,
    pub results: Vec<SearchHit>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

impl SearchResponse {
    pub fn error(msg: impl Into<String>) -> Self {
        Self {
            ok: false,
            mode: "bm25".to_string(),
            total_chunks: 0,
            results: Vec::new(),
            error: Some(msg.into()),
        }
    }
}

impl RagIndex {
    pub fn search(&self, req: &SearchRequest) -> SearchResponse {
        let num_chunks = self.chunks.len();
        if num_chunks == 0 {
            return SearchResponse {
                ok: true,
                mode: "bm25".to_string(),
                total_chunks: 0,
                results: Vec::new(),
                error: None,
            };
        }

        let top_k = req.top_k.clamp(1, 20);
        let max_per_doc = if req.max_per_doc == 0 {
            2
        } else {
            req.max_per_doc
        };

        // 1. BM25 lexical scoring over precomputed inverted index.
        let mut bm25_scores = vec![0.0_f32; num_chunks];
        let avg_dl = self.avg_doc_len.max(1.0);
        let query_terms = tokenize_query_weighted(&req.query);

        for (term, q_weight) in &query_terms {
            if let Some(&term_id) = self.term_to_id.get(term) {
                let idf = self.idf[term_id as usize];
                if idf <= 0.0 {
                    continue;
                }
                for &(chunk_idx, tf) in &self.inverted_index[term_id as usize] {
                    let idx = chunk_idx as usize;
                    let dl = self.chunks[idx].token_len.max(1) as f32;
                    let denom = tf + BM25_K1 * (1.0 - BM25_B + BM25_B * (dl / avg_dl));
                    let contribution = *q_weight * idf * (tf * (BM25_K1 + 1.0)) / denom;
                    bm25_scores[idx] += contribution;
                }
            }
        }

        // 2. Optional dense Int8 cosine similarity.
        let q_norm = if self.has_vectors()
            && !req.query_embedding.is_empty()
            && req.query_embedding.len() == self.embedding_dim as usize
        {
            let norm_sq: f64 = req
                .query_embedding
                .iter()
                .map(|&v| {
                    let vf = if v.is_finite() { v as f64 } else { 0.0 };
                    vf * vf
                })
                .sum();
            norm_sq.sqrt() as f32
        } else {
            0.0
        };

        let use_hybrid = q_norm > f32::EPSILON && q_norm.is_finite();
        let mut dense_scores = vec![0.0_f32; num_chunks];

        if use_hybrid {
            for (idx, chunk) in self.chunks.iter().enumerate() {
                let c_norm = self.chunk_vec_norms[idx];
                if chunk.vec_scale <= 0.0 || c_norm <= f32::EPSILON {
                    continue;
                }
                let mut dot = 0.0_f64;
                for (&q, &v) in req.query_embedding.iter().zip(chunk.vec_q8.iter()) {
                    dot += (q as f64) * (v as f64);
                }
                let cos = (dot / ((q_norm as f64) * (c_norm as f64))) as f32;
                if cos.is_finite() {
                    dense_scores[idx] = cos;
                }
            }
        }

        // 3. Score combination (Hybrid RRF or pure Rust BM25 fallback).
        let mut ranked_indices: Vec<(usize, f32)> = Vec::new();
        let mode = if use_hybrid {
            let mut bm25_order: Vec<usize> = (0..num_chunks)
                .filter(|&i| bm25_scores[i] > 0.0)
                .collect();
            bm25_order.sort_by(|&a, &b| cmp_desc_with_tiebreak(self, bm25_scores[a], a, bm25_scores[b], b));

            let mut dense_order: Vec<usize> = (0..num_chunks)
                .filter(|&i| dense_scores[i] >= MIN_DENSE_SCORE)
                .collect();
            dense_order.sort_by(|&a, &b| cmp_desc_with_tiebreak(self, dense_scores[a], a, dense_scores[b], b));
            dense_order.truncate(DENSE_CANDIDATE_LIMIT);

            let mut rrf_scores = vec![0.0_f32; num_chunks];
            for (rank, &idx) in bm25_order.iter().enumerate() {
                rrf_scores[idx] += 1.0 / (RRF_K + (rank as f32) + 1.0);
            }
            for (rank, &idx) in dense_order.iter().enumerate() {
                rrf_scores[idx] += 1.0 / (RRF_K + (rank as f32) + 1.0);
            }

            for (idx, &rrf) in rrf_scores.iter().enumerate() {
                if rrf > 0.0 {
                    // Gently damp priority around 1.0 in RRF space so flagship docs break
                    // close ties without allowing low-ranked chunks to invert rank #1.
                    let priority_mult =
                        (1.0 + (self.chunks[idx].priority - 1.0) * 0.25).clamp(0.5, 1.5);
                    ranked_indices.push((idx, rrf * priority_mult));
                }
            }
            "hybrid"
        } else {
            for (idx, &bm25) in bm25_scores.iter().enumerate() {
                if bm25 > 0.0 {
                    let priority_mult = self.chunks[idx].priority.clamp(0.5, 2.0);
                    ranked_indices.push((idx, bm25 * priority_mult));
                }
            }
            "bm25"
        };

        ranked_indices.sort_by(|&(a, sa), &(b, sb)| cmp_desc_with_tiebreak(self, sa, a, sb, b));

        // 4. Diversity cap (max `max_per_doc` chunks per doc_id).
        let mut doc_counts: HashMap<&str, usize> = HashMap::new();
        let mut results = Vec::with_capacity(top_k);

        for (idx, final_score) in ranked_indices {
            if results.len() >= top_k {
                break;
            }
            let chunk = &self.chunks[idx];
            let count = doc_counts.entry(chunk.doc_id.as_str()).or_insert(0);
            if *count >= max_per_doc {
                continue;
            }
            *count += 1;

            results.push(SearchHit {
                chunk_id: chunk.chunk_id.clone(),
                doc_id: chunk.doc_id.clone(),
                title: chunk.title.clone(),
                category: chunk.category.clone(),
                source_label: chunk.source_label.clone(),
                source_url: chunk.source_url.clone(),
                section_heading: chunk.section_heading.clone(),
                content: chunk.content.clone(),
                tags: chunk.tags.clone(),
                priority: chunk.priority,
                score: final_score,
                bm25_score: bm25_scores[idx],
                dense_score: dense_scores[idx],
            });
        }

        SearchResponse {
            ok: true,
            mode: mode.to_string(),
            total_chunks: num_chunks,
            results,
            error: None,
        }
    }
}

fn cmp_desc_with_tiebreak(
    index: &RagIndex,
    score_a: f32,
    idx_a: usize,
    score_b: f32,
    idx_b: usize,
) -> Ordering {
    score_b
        .partial_cmp(&score_a)
        .unwrap_or(Ordering::Equal)
        .then_with(|| {
            index.chunks[idx_b]
                .priority
                .partial_cmp(&index.chunks[idx_a].priority)
                .unwrap_or(Ordering::Equal)
        })
        .then_with(|| index.chunks[idx_a].chunk_id.cmp(&index.chunks[idx_b].chunk_id))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::format::RawChunkInput;

    fn sample_chunk(
        chunk_id: &str,
        doc_id: &str,
        title: &str,
        tags: &[&str],
        content: &str,
        priority: f32,
        vector: Option<Vec<f32>>,
    ) -> RawChunkInput {
        RawChunkInput {
            chunk_id: chunk_id.to_string(),
            doc_id: doc_id.to_string(),
            title: title.to_string(),
            category: "project".to_string(),
            source_label: "Test Source".to_string(),
            source_url: "https://example.com".to_string(),
            priority,
            tags: tags.iter().map(|s| s.to_string()).collect(),
            section_heading: title.to_string(),
            content: content.to_string(),
            vector,
        }
    }

    #[test]
    fn bm25_ranks_relevant_bilingual_document_first() {
        let idx = RagIndex::from_raw_chunks(vec![
            sample_chunk(
                "londri#c01",
                "project-londri-pos",
                "Londri POS Accrual Ledger",
                &["londri", "pos", "accrual", "cash"],
                "Separates cash-in settlements from accrual order turnover using BigInt integer cents.",
                1.2,
                None,
            ),
            sample_chunk(
                "grpc#c01",
                "project-rest-vs-grpc",
                "REST vs gRPC Benchmark IEEE 11804203",
                &["nestjs", "grpc", "k6"],
                "Executed 144 K6 runs showing +45.9% gRPC RPS and 100KB HTTP/2 TCP HoL tipping point.",
                1.2,
                None,
            ),
            sample_chunk(
                "qris#c01",
                "project-qris-emvco",
                "Dynamic QRIS EMVCo Gateway",
                &["qris", "emvco", "crc16"],
                "Stateless generate-only converter mutating Tag 01, Tag 54, and CRC16-CCITT checksum.",
                1.2,
                None,
            ),
        ])
        .unwrap();

        let resp = idx.search(&SearchRequest {
            query: "Bagaimana sistem memisahkan laporan akrual dan kas?".to_string(),
            top_k: 3,
            query_embedding: vec![],
            max_per_doc: 2,
        });

        assert!(resp.ok);
        assert_eq!(resp.mode, "bm25");
        assert!(!resp.results.is_empty());
        assert_eq!(resp.results[0].doc_id, "project-londri-pos");
    }

    #[test]
    fn hybrid_rrf_combines_bm25_and_dense_and_falls_back_cleanly() {
        let idx = RagIndex::from_raw_chunks(vec![
            sample_chunk(
                "a#c01",
                "doc-a",
                "NestJS gRPC Benchmark",
                &["grpc", "nestjs"],
                "HTTP/2 Protobuf microservice throughput study.",
                1.0,
                Some(vec![1.0, 0.0, 0.0, 0.0]),
            ),
            sample_chunk(
                "b#c01",
                "doc-b",
                "QRIS EMVCo Payment",
                &["qris", "crc16"],
                "Dynamic EMVCo Tag 54 CRC16-CCITT generator.",
                1.0,
                Some(vec![0.0, 1.0, 0.0, 0.0]),
            ),
            sample_chunk(
                "c#c01",
                "doc-c",
                "Semantic Neighbor",
                &["payments"],
                "Stateless checkout payload checksum validation.",
                1.0,
                Some(vec![0.1, 0.99, 0.0, 0.0]),
            ),
        ])
        .unwrap();

        // Hybrid mode with embedding aligned to doc-b & doc-c
        let hybrid = idx.search(&SearchRequest {
            query: "QRIS CRC16".to_string(),
            top_k: 3,
            query_embedding: vec![0.0, 1.0, 0.0, 0.0],
            max_per_doc: 2,
        });
        assert_eq!(hybrid.mode, "hybrid");
        assert_eq!(hybrid.results[0].doc_id, "doc-b");
        assert!(hybrid.results[0].dense_score > 0.99);
        assert!(hybrid.results[0].bm25_score > 0.0);
        // Semantic neighbor without exact lexical hit is surfaced via dense cosine
        assert!(hybrid.results.iter().any(|h| h.doc_id == "doc-c"));

        // Empty query_embedding -> automatic pure Rust BM25 fallback
        let fallback = idx.search(&SearchRequest {
            query: "QRIS CRC16".to_string(),
            top_k: 3,
            query_embedding: vec![],
            max_per_doc: 2,
        });
        assert_eq!(fallback.mode, "bm25");
        assert_eq!(fallback.results[0].doc_id, "doc-b");
        assert_eq!(fallback.results[0].dense_score, 0.0);
    }

    #[test]
    fn enforces_diversity_cap_max_two_chunks_per_doc() {
        let mut chunks = Vec::new();
        for i in 1..=5 {
            chunks.push(sample_chunk(
                &format!("doc-a#c0{}", i),
                "doc-a",
                "Londri POS Architecture",
                &["londri", "pos", "prisma"],
                "Londri POS Prisma PostgreSQL accrual cash ledger details.",
                1.2,
                None,
            ));
        }
        chunks.push(sample_chunk(
            "doc-b#c01",
            "doc-b",
            "Recruiter FAQ",
            &["faq", "londri"],
            "Overview mentioning Londri POS system.",
            1.0,
            None,
        ));
        chunks.push(sample_chunk(
            "doc-c#c01",
            "doc-c",
            "Profile CV",
            &["profile", "londri"],
            "Profile listing Londri POS flagship system.",
            1.0,
            None,
        ));

        let idx = RagIndex::from_raw_chunks(chunks).unwrap();
        let resp = idx.search(&SearchRequest {
            query: "Londri POS Prisma".to_string(),
            top_k: 5,
            query_embedding: vec![],
            max_per_doc: 2,
        });

        let doc_a_count = resp
            .results
            .iter()
            .filter(|h| h.doc_id == "doc-a")
            .count();
        assert_eq!(doc_a_count, 2);
        assert!(resp.results.iter().any(|h| h.doc_id == "doc-b"));
        assert!(resp.results.iter().any(|h| h.doc_id == "doc-c"));
    }
}
