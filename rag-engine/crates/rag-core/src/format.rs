use std::collections::{BTreeMap, HashMap};
use std::fmt;

use crate::tokenizer::tokenize_document;

pub const MAGIC: &[u8; 8] = b"KBRAG001";
pub const FORMAT_VERSION: u32 = 1;
pub const FLAG_HAS_VECTORS: u32 = 1;

const TITLE_WEIGHT: f32 = 3.0;
const HEADING_WEIGHT: f32 = 2.5;
const TAG_WEIGHT: f32 = 2.5;
const CONTENT_WEIGHT: f32 = 1.0;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FormatError {
    InvalidMagic,
    UnsupportedVersion(u32),
    UnexpectedEof,
    InvalidUtf8,
    InvalidTermId(u32),
    InconsistentVectors(String),
    TooLarge(String),
}

impl fmt::Display for FormatError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            FormatError::InvalidMagic => write!(f, "invalid binary index magic (expected KBRAG001)"),
            FormatError::UnsupportedVersion(v) => write!(f, "unsupported binary index version {}", v),
            FormatError::UnexpectedEof => write!(f, "unexpected end of binary index buffer"),
            FormatError::InvalidUtf8 => write!(f, "invalid UTF-8 string in binary index"),
            FormatError::InvalidTermId(id) => write!(f, "out-of-bounds term_id {} in chunk posting", id),
            FormatError::InconsistentVectors(msg) => write!(f, "inconsistent vectors: {}", msg),
            FormatError::TooLarge(msg) => write!(f, "binary index size limit exceeded: {}", msg),
        }
    }
}

impl std::error::Error for FormatError {}

#[derive(Debug, Clone)]
pub struct RawChunkInput {
    pub chunk_id: String,
    pub doc_id: String,
    pub title: String,
    pub category: String,
    pub source_label: String,
    pub source_url: String,
    pub priority: f32,
    pub tags: Vec<String>,
    pub section_heading: String,
    pub content: String,
    pub vector: Option<Vec<f32>>,
}

#[derive(Debug, Clone)]
pub struct VocabEntry {
    pub term: String,
    pub doc_freq: u32,
}

#[derive(Debug, Clone)]
pub struct ChunkRecord {
    pub chunk_id: String,
    pub doc_id: String,
    pub title: String,
    pub category: String,
    pub source_label: String,
    pub source_url: String,
    pub priority: f32,
    pub tags: Vec<String>,
    pub section_heading: String,
    pub content: String,
    pub token_len: u32,
    pub postings: Vec<(u32, f32)>,
    pub vec_scale: f32,
    pub vec_q8: Vec<i8>,
}

#[derive(Debug, Clone)]
pub struct RagIndex {
    pub version: u32,
    pub flags: u32,
    pub embedding_dim: u32,
    pub avg_doc_len: f32,
    pub vocab: Vec<VocabEntry>,
    pub chunks: Vec<ChunkRecord>,
    // Derived runtime lookup structures (rebuilt on build & decode)
    pub(crate) term_to_id: HashMap<String, u32>,
    pub(crate) inverted_index: Vec<Vec<(u32, f32)>>,
    pub(crate) idf: Vec<f32>,
    pub(crate) chunk_vec_norms: Vec<f32>,
}

/// Symmetric Int8 scalar quantization: `scale = max_abs / 127.0`.
pub fn quantize_f32_to_i8(vec: &[f32]) -> (f32, Vec<i8>) {
    let max_abs = vec
        .iter()
        .copied()
        .fold(0.0_f32, |acc, v| if v.is_finite() { acc.max(v.abs()) } else { acc });

    if max_abs <= f32::EPSILON || !max_abs.is_finite() {
        return (0.0, vec![0_i8; vec.len()]);
    }

    let scale = max_abs / 127.0_f32;
    let inv_scale = 127.0_f32 / max_abs;
    let q8 = vec
        .iter()
        .map(|&v| {
            if !v.is_finite() {
                0_i8
            } else {
                (v * inv_scale).round().clamp(-127.0_f32, 127.0_f32) as i8
            }
        })
        .collect();

    (scale, q8)
}

pub fn dequantize_i8_to_f32(scale: f32, q8: &[i8]) -> Vec<f32> {
    q8.iter().map(|&v| (v as f32) * scale).collect()
}

pub fn cosine_similarity_f32(a: &[f32], b: &[f32]) -> f32 {
    if a.len() != b.len() || a.is_empty() {
        return 0.0;
    }
    let mut dot = 0.0_f64;
    let mut norm_a = 0.0_f64;
    let mut norm_b = 0.0_f64;
    for (&x, &y) in a.iter().zip(b.iter()) {
        let xf = x as f64;
        let yf = y as f64;
        dot += xf * yf;
        norm_a += xf * xf;
        norm_b += yf * yf;
    }
    let denom = norm_a.sqrt() * norm_b.sqrt();
    if denom <= 1e-12 {
        0.0
    } else {
        (dot / denom) as f32
    }
}

impl RagIndex {
    pub fn has_vectors(&self) -> bool {
        (self.flags & FLAG_HAS_VECTORS) != 0 && self.embedding_dim > 0
    }

    /// Builds a `RagIndex` directly from raw chunks using the shared `rag-core` tokenizer
    /// with boosted weights for title, section heading, and tags.
    pub fn from_raw_chunks(inputs: Vec<RawChunkInput>) -> Result<Self, FormatError> {
        let mut expected_dim: Option<usize> = None;
        let mut any_vectors = false;
        let mut any_missing = false;

        for item in &inputs {
            match &item.vector {
                Some(v) if !v.is_empty() => {
                    any_vectors = true;
                    match expected_dim {
                        None => expected_dim = Some(v.len()),
                        Some(d) if d != v.len() => {
                            return Err(FormatError::InconsistentVectors(format!(
                                "chunk {} has dim {}, expected {}",
                                item.chunk_id,
                                v.len(),
                                d
                            )));
                        }
                        _ => {}
                    }
                }
                _ => {
                    any_missing = true;
                }
            }
        }

        if any_vectors && any_missing {
            return Err(FormatError::InconsistentVectors(
                "some chunks have embeddings while others do not".to_string(),
            ));
        }

        let has_vectors = any_vectors && expected_dim.unwrap_or(0) > 0;
        let embedding_dim = if has_vectors {
            expected_dim.unwrap_or(0) as u32
        } else {
            0
        };
        let flags = if has_vectors { FLAG_HAS_VECTORS } else { 0 };

        // First pass: tokenize each chunk with field weights and compute document frequencies.
        let mut chunk_term_maps: Vec<(BTreeMap<String, f32>, u32)> =
            Vec::with_capacity(inputs.len());
        let mut doc_freqs: BTreeMap<String, u32> = BTreeMap::new();
        let mut total_token_len: u64 = 0;

        for item in &inputs {
            let mut weights: BTreeMap<String, f32> = BTreeMap::new();

            for tok in tokenize_document(&item.title) {
                *weights.entry(tok).or_insert(0.0) += TITLE_WEIGHT;
            }
            for tok in tokenize_document(&item.section_heading) {
                *weights.entry(tok).or_insert(0.0) += HEADING_WEIGHT;
            }
            for tag in &item.tags {
                for tok in tokenize_document(tag) {
                    *weights.entry(tok).or_insert(0.0) += TAG_WEIGHT;
                }
            }
            for tok in tokenize_document(&item.content) {
                *weights.entry(tok).or_insert(0.0) += CONTENT_WEIGHT;
            }

            let token_len = weights
                .values()
                .copied()
                .sum::<f32>()
                .round()
                .max(1.0) as u32;
            total_token_len += token_len as u64;

            for term in weights.keys() {
                *doc_freqs.entry(term.clone()).or_insert(0) += 1;
            }

            chunk_term_maps.push((weights, token_len));
        }

        let avg_doc_len = if inputs.is_empty() {
            0.0
        } else {
            (total_token_len as f64 / inputs.len() as f64) as f32
        };

        // Deterministic sorted vocabulary table.
        let mut vocab = Vec::with_capacity(doc_freqs.len());
        let mut term_to_id = HashMap::with_capacity(doc_freqs.len());
        for (idx, (term, df)) in doc_freqs.into_iter().enumerate() {
            let id = idx as u32;
            term_to_id.insert(term.clone(), id);
            vocab.push(VocabEntry { term, doc_freq: df });
        }

        let mut chunks = Vec::with_capacity(inputs.len());
        for (item, (weights, token_len)) in inputs.into_iter().zip(chunk_term_maps.into_iter()) {
            let mut postings = Vec::with_capacity(weights.len());
            for (term, tf) in weights {
                if let Some(&term_id) = term_to_id.get(&term) {
                    postings.push((term_id, tf));
                }
            }
            postings.sort_unstable_by_key(|&(tid, _)| tid);

            let (vec_scale, vec_q8) = if has_vectors {
                let vec = item.vector.unwrap_or_default();
                quantize_f32_to_i8(&vec)
            } else {
                (0.0, Vec::new())
            };

            chunks.push(ChunkRecord {
                chunk_id: item.chunk_id,
                doc_id: item.doc_id,
                title: item.title,
                category: item.category,
                source_label: item.source_label,
                source_url: item.source_url,
                priority: if item.priority.is_finite() && item.priority > 0.0 {
                    item.priority
                } else {
                    1.0
                },
                tags: item.tags,
                section_heading: item.section_heading,
                content: item.content,
                token_len,
                postings,
                vec_scale,
                vec_q8,
            });
        }

        Ok(Self::finalize(
            FORMAT_VERSION,
            flags,
            embedding_dim,
            avg_doc_len,
            vocab,
            chunks,
        ))
    }

    fn finalize(
        version: u32,
        flags: u32,
        embedding_dim: u32,
        avg_doc_len: f32,
        vocab: Vec<VocabEntry>,
        chunks: Vec<ChunkRecord>,
    ) -> Self {
        let mut term_to_id = HashMap::with_capacity(vocab.len());
        let mut idf = Vec::with_capacity(vocab.len());
        let n = chunks.len() as f32;

        for (i, entry) in vocab.iter().enumerate() {
            term_to_id.insert(entry.term.clone(), i as u32);
            let df = entry.doc_freq as f32;
            let val = if n > 0.0 {
                (((n - df + 0.5) / (df + 0.5)) + 1.0).ln()
            } else {
                0.0
            };
            idf.push(val.max(0.0));
        }

        let mut inverted_index: Vec<Vec<(u32, f32)>> = vec![Vec::new(); vocab.len()];
        let mut chunk_vec_norms = Vec::with_capacity(chunks.len());

        for (chunk_idx, chunk) in chunks.iter().enumerate() {
            for &(term_id, tf) in &chunk.postings {
                if let Some(list) = inverted_index.get_mut(term_id as usize) {
                    list.push((chunk_idx as u32, tf));
                }
            }

            let norm_sq: f64 = chunk
                .vec_q8
                .iter()
                .map(|&v| {
                    let vf = v as f64;
                    vf * vf
                })
                .sum();
            chunk_vec_norms.push(norm_sq.sqrt() as f32);
        }

        Self {
            version,
            flags,
            embedding_dim,
            avg_doc_len,
            vocab,
            chunks,
            term_to_id,
            inverted_index,
            idf,
            chunk_vec_norms,
        }
    }

    /// Encodes the index into the compact `KBRAG001` little-endian binary format.
    pub fn encode(&self) -> Vec<u8> {
        let mut buf = Vec::with_capacity(64 * 1024);

        buf.extend_from_slice(MAGIC);
        write_u32(&mut buf, self.version);
        write_u32(&mut buf, self.flags);
        write_u32(&mut buf, self.embedding_dim);
        write_f32(&mut buf, self.avg_doc_len);

        write_u32(&mut buf, self.vocab.len() as u32);
        for entry in &self.vocab {
            write_str(&mut buf, &entry.term);
            write_u32(&mut buf, entry.doc_freq);
        }

        let has_vecs = self.has_vectors();
        write_u32(&mut buf, self.chunks.len() as u32);
        for chunk in &self.chunks {
            write_str(&mut buf, &chunk.chunk_id);
            write_str(&mut buf, &chunk.doc_id);
            write_str(&mut buf, &chunk.title);
            write_str(&mut buf, &chunk.category);
            write_str(&mut buf, &chunk.source_label);
            write_str(&mut buf, &chunk.source_url);
            write_f32(&mut buf, chunk.priority);

            write_u32(&mut buf, chunk.tags.len() as u32);
            for tag in &chunk.tags {
                write_str(&mut buf, tag);
            }

            write_str(&mut buf, &chunk.section_heading);
            write_str(&mut buf, &chunk.content);
            write_u32(&mut buf, chunk.token_len);

            write_u32(&mut buf, chunk.postings.len() as u32);
            for &(term_id, tf) in &chunk.postings {
                write_u32(&mut buf, term_id);
                write_f32(&mut buf, tf);
            }

            if has_vecs {
                write_f32(&mut buf, chunk.vec_scale);
                let dim = self.embedding_dim as usize;
                for i in 0..dim {
                    let q = chunk.vec_q8.get(i).copied().unwrap_or(0);
                    buf.push(q as u8);
                }
            }
        }

        buf
    }

    /// Decodes a `KBRAG001` binary buffer and constructs runtime inverted/IDF structures.
    pub fn decode(data: &[u8]) -> Result<Self, FormatError> {
        let mut cursor = ByteReader::new(data);

        let magic = cursor.read_bytes(8)?;
        if magic != MAGIC {
            return Err(FormatError::InvalidMagic);
        }

        let version = cursor.read_u32()?;
        if version != FORMAT_VERSION {
            return Err(FormatError::UnsupportedVersion(version));
        }

        let flags = cursor.read_u32()?;
        let embedding_dim = cursor.read_u32()?;
        let avg_doc_len = cursor.read_f32()?;

        if embedding_dim > 8192 {
            return Err(FormatError::TooLarge(format!(
                "embedding_dim {} exceeds max 8192",
                embedding_dim
            )));
        }

        let vocab_count = cursor.read_u32()? as usize;
        if vocab_count > 1_000_000 {
            return Err(FormatError::TooLarge(format!(
                "vocab_count {} exceeds limit",
                vocab_count
            )));
        }
        let mut vocab = Vec::with_capacity(vocab_count);
        for _ in 0..vocab_count {
            let term = cursor.read_string()?;
            let doc_freq = cursor.read_u32()?;
            vocab.push(VocabEntry { term, doc_freq });
        }

        let has_vecs = (flags & FLAG_HAS_VECTORS) != 0 && embedding_dim > 0;
        let chunk_count = cursor.read_u32()? as usize;
        if chunk_count > 100_000 {
            return Err(FormatError::TooLarge(format!(
                "chunk_count {} exceeds limit",
                chunk_count
            )));
        }
        let mut chunks = Vec::with_capacity(chunk_count);

        for _ in 0..chunk_count {
            let chunk_id = cursor.read_string()?;
            let doc_id = cursor.read_string()?;
            let title = cursor.read_string()?;
            let category = cursor.read_string()?;
            let source_label = cursor.read_string()?;
            let source_url = cursor.read_string()?;
            let priority = cursor.read_f32()?;

            let tags_len = cursor.read_u32()? as usize;
            if tags_len > 1024 {
                return Err(FormatError::TooLarge("tags_len exceeds limit".to_string()));
            }
            let mut tags = Vec::with_capacity(tags_len);
            for _ in 0..tags_len {
                tags.push(cursor.read_string()?);
            }

            let section_heading = cursor.read_string()?;
            let content = cursor.read_string()?;
            let token_len = cursor.read_u32()?;

            let postings_len = cursor.read_u32()? as usize;
            if postings_len > vocab_count {
                return Err(FormatError::TooLarge(
                    "postings_len exceeds vocabulary size".to_string(),
                ));
            }
            let mut postings = Vec::with_capacity(postings_len);
            for _ in 0..postings_len {
                let term_id = cursor.read_u32()?;
                if (term_id as usize) >= vocab_count {
                    return Err(FormatError::InvalidTermId(term_id));
                }
                let tf = cursor.read_f32()?;
                postings.push((term_id, tf));
            }

            let (vec_scale, vec_q8) = if has_vecs {
                let scale = cursor.read_f32()?;
                let raw_bytes = cursor.read_bytes(embedding_dim as usize)?;
                let q8 = raw_bytes.iter().map(|&b| b as i8).collect();
                (scale, q8)
            } else {
                (0.0, Vec::new())
            };

            chunks.push(ChunkRecord {
                chunk_id,
                doc_id,
                title,
                category,
                source_label,
                source_url,
                priority,
                tags,
                section_heading,
                content,
                token_len,
                postings,
                vec_scale,
                vec_q8,
            });
        }

        Ok(Self::finalize(
            version,
            flags,
            embedding_dim,
            avg_doc_len,
            vocab,
            chunks,
        ))
    }
}

fn write_u32(buf: &mut Vec<u8>, v: u32) {
    buf.extend_from_slice(&v.to_le_bytes());
}

fn write_f32(buf: &mut Vec<u8>, v: f32) {
    buf.extend_from_slice(&v.to_le_bytes());
}

fn write_str(buf: &mut Vec<u8>, s: &str) {
    let bytes = s.as_bytes();
    write_u32(buf, bytes.len() as u32);
    buf.extend_from_slice(bytes);
}

struct ByteReader<'a> {
    data: &'a [u8],
    pos: usize,
}

impl<'a> ByteReader<'a> {
    fn new(data: &'a [u8]) -> Self {
        Self { data, pos: 0 }
    }

    fn read_bytes(&mut self, len: usize) -> Result<&'a [u8], FormatError> {
        let end = self.pos.checked_add(len).ok_or(FormatError::UnexpectedEof)?;
        if end > self.data.len() {
            return Err(FormatError::UnexpectedEof);
        }
        let slice = &self.data[self.pos..end];
        self.pos = end;
        Ok(slice)
    }

    fn read_u32(&mut self) -> Result<u32, FormatError> {
        let bytes = self.read_bytes(4)?;
        Ok(u32::from_le_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]))
    }

    fn read_f32(&mut self) -> Result<f32, FormatError> {
        let bytes = self.read_bytes(4)?;
        Ok(f32::from_le_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]))
    }

    fn read_string(&mut self) -> Result<String, FormatError> {
        let len = self.read_u32()? as usize;
        let bytes = self.read_bytes(len)?;
        std::str::from_utf8(bytes)
            .map(|s| s.to_string())
            .map_err(|_| FormatError::InvalidUtf8)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn binary_format_roundtrip_and_error_guards() {
        let raw = vec![
            RawChunkInput {
                chunk_id: "doc-1#c01".to_string(),
                doc_id: "doc-1".to_string(),
                title: "REST vs gRPC Benchmark".to_string(),
                category: "project".to_string(),
                source_label: "IEEE #11804203".to_string(),
                source_url: "https://ieeexplore.ieee.org/abstract/document/11804203".to_string(),
                priority: 1.2,
                tags: vec!["nestjs".to_string(), "grpc".to_string()],
                section_heading: "Experimental Matrix".to_string(),
                content: "gRPC achieved +45.9% RPS over HTTP/1.1 REST on 1KB payloads.".to_string(),
                vector: Some(vec![0.5, -0.25, 0.75, 0.1]),
            },
            RawChunkInput {
                chunk_id: "doc-2#c01".to_string(),
                doc_id: "doc-2".to_string(),
                title: "Dynamic QRIS EMVCo".to_string(),
                category: "project".to_string(),
                source_label: "GitHub".to_string(),
                source_url: "https://github.com/NaufalAnantaSE/dynamic-qirs-generator".to_string(),
                priority: 1.0,
                tags: vec!["qris".to_string(), "crc16".to_string()],
                section_heading: "TLV Parser".to_string(),
                content: "Computes CRC16-CCITT over Tag 01 and Tag 54.".to_string(),
                vector: Some(vec![-0.4, 0.8, -0.1, 0.3]),
            },
        ];

        let idx = RagIndex::from_raw_chunks(raw).expect("index build should succeed");
        let encoded = idx.encode();
        assert_eq!(&encoded[..8], MAGIC);

        let decoded = RagIndex::decode(&encoded).expect("decode should succeed");
        assert_eq!(decoded.version, FORMAT_VERSION);
        assert!(decoded.has_vectors());
        assert_eq!(decoded.embedding_dim, 4);
        assert_eq!(decoded.vocab.len(), idx.vocab.len());
        assert_eq!(decoded.chunks.len(), 2);
        assert_eq!(decoded.chunks[0].chunk_id, "doc-1#c01");
        assert_eq!(decoded.chunks[0].vec_q8, idx.chunks[0].vec_q8);
        assert!((decoded.chunks[0].vec_scale - idx.chunks[0].vec_scale).abs() < 1e-7);
        assert_eq!(decoded.chunks[1].tags, vec!["qris", "crc16"]);

        // Error checks
        assert_eq!(RagIndex::decode(b"BADMAGIC").unwrap_err(), FormatError::InvalidMagic);
        assert_eq!(
            RagIndex::decode(&encoded[..20]).unwrap_err(),
            FormatError::UnexpectedEof
        );
    }

    #[test]
    fn int8_quantization_preserves_cosine_fidelity_above_0995() {
        let mut vec = Vec::with_capacity(768);
        for i in 0..768 {
            let x = (i as f32) * 0.137;
            vec.push(x.sin() * 0.6 + (x * 2.3).cos() * 0.4);
        }

        let (scale, q8) = quantize_f32_to_i8(&vec);
        assert!(scale > 0.0);
        let deq = dequantize_i8_to_f32(scale, &q8);
        let cos = cosine_similarity_f32(&vec, &deq);
        assert!(
            cos > 0.995,
            "expected Int8 quantization cosine > 0.995, got {}",
            cos
        );

        let (zero_scale, zero_q8) = quantize_f32_to_i8(&[0.0; 8]);
        assert_eq!(zero_scale, 0.0);
        assert_eq!(zero_q8, vec![0_i8; 8]);
    }
}
