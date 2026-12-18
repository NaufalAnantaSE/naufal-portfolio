use std::collections::{HashMap, HashSet};
use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process;
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use rag_core::format::{RagIndex, RawChunkInput, FORMAT_VERSION, MAGIC};
use serde::{Deserialize, Serialize};

const EMBEDDING_MODEL: &str = "gemini-embedding-001";
const EMBEDDING_DIM: usize = 768;
const TARGET_WORDS: usize = 350;
const MAX_WORDS: usize = 450;
const OVERLAP_WORDS: usize = 50;
const SECTION_FLUSH_MIN_WORDS: usize = 160;

#[derive(Debug)]
struct CliArgs {
    input: PathBuf,
    output: PathBuf,
    manifest: PathBuf,
    bm25_only: bool,
}

#[derive(Debug, Clone)]
struct Frontmatter {
    id: String,
    title: String,
    category: String,
    tags: Vec<String>,
    source_label: String,
    source_url: String,
    updated_at: String,
    visibility: String,
    priority: f32,
}

#[derive(Debug, Clone)]
struct MdBlock {
    text: String,
    words: usize,
    is_code: bool,
    starts_h2: bool,
    section_heading: String,
}

#[derive(Debug, Clone)]
struct ChunkDraft {
    section_heading: String,
    content: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct ManifestDocument {
    id: String,
    title: String,
    category: String,
    source_label: String,
    source_url: String,
    updated_at: String,
    priority: f32,
    chunk_count: usize,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct IndexManifest {
    format_version: u32,
    magic: String,
    built_at: String,
    mode: String,
    embedding_model: Option<String>,
    embedding_dim: u32,
    doc_count: usize,
    chunk_count: usize,
    vocab_size: usize,
    avg_doc_len: f32,
    index_size_bytes: usize,
    documents: Vec<ManifestDocument>,
}

#[derive(Debug, Deserialize)]
struct GeminiEmbedResponse {
    embedding: GeminiEmbeddingValues,
}

#[derive(Debug, Deserialize)]
struct GeminiEmbeddingValues {
    values: Vec<f32>,
}

fn parse_args() -> Result<CliArgs, String> {
    let mut input = PathBuf::from("knowledge");
    let mut output = PathBuf::from("src/lib/rag/knowledge.bin");
    let mut manifest = PathBuf::from("src/lib/rag/index-manifest.json");
    let mut bm25_only = false;

    let args: Vec<String> = env::args().skip(1).collect();
    let mut i = 0;
    while i < args.len() {
        match args[i].as_str() {
            "--input" => {
                i += 1;
                input = PathBuf::from(args.get(i).ok_or("--input requires a path")?);
            }
            "--output" => {
                i += 1;
                output = PathBuf::from(args.get(i).ok_or("--output requires a path")?);
            }
            "--manifest" => {
                i += 1;
                manifest = PathBuf::from(args.get(i).ok_or("--manifest requires a path")?);
            }
            "--bm25-only" => {
                bm25_only = true;
            }
            "--help" | "-h" => {
                println!(
                    "Usage: rag-indexer [--input <dir>] [--output <bin>] [--manifest <json>] [--bm25-only]"
                );
                process::exit(0);
            }
            other => {
                return Err(format!("unknown argument: {}", other));
            }
        }
        i += 1;
    }

    Ok(CliArgs {
        input,
        output,
        manifest,
        bm25_only,
    })
}

fn collect_markdown_files(dir: &Path) -> Result<Vec<PathBuf>, String> {
    if !dir.exists() {
        return Err(format!("input directory does not exist: {}", dir.display()));
    }
    let mut files = Vec::new();
    collect_markdown_recursive(dir, &mut files)?;
    files.sort();
    Ok(files)
}

fn collect_markdown_recursive(dir: &Path, out: &mut Vec<PathBuf>) -> Result<(), String> {
    let entries = fs::read_dir(dir)
        .map_err(|e| format!("failed reading directory {}: {}", dir.display(), e))?;
    for entry in entries {
        let entry = entry.map_err(|e| format!("dir entry error: {}", e))?;
        let path = entry.path();
        if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
            if name.starts_with('.') {
                continue;
            }
        }
        if path.is_dir() {
            collect_markdown_recursive(&path, out)?;
        } else if path.extension().and_then(|e| e.to_str()) == Some("md") {
            out.push(path);
        }
    }
    Ok(())
}

fn unquote(raw: &str) -> String {
    let s = raw.trim();
    if s.len() >= 2
        && ((s.starts_with('"') && s.ends_with('"')) || (s.starts_with('\'') && s.ends_with('\'')))
    {
        s[1..s.len() - 1].to_string()
    } else {
        s.to_string()
    }
}

fn strip_inline_comment(raw: &str) -> &str {
    let mut in_double = false;
    let mut in_single = false;
    let bytes = raw.as_bytes();
    for (idx, &b) in bytes.iter().enumerate() {
        match b {
            b'"' if !in_single => in_double = !in_double,
            b'\'' if !in_double => in_single = !in_single,
            b'#' if !in_double && !in_single => {
                if idx == 0 || bytes[idx - 1].is_ascii_whitespace() {
                    return raw[..idx].trim_end();
                }
            }
            _ => {}
        }
    }
    raw.trim()
}

fn parse_inline_tags(raw: &str) -> Result<Vec<String>, String> {
    let s = strip_inline_comment(raw).trim();
    if !(s.starts_with('[') && s.ends_with(']')) {
        return Err(format!("expected inline YAML array for tags, got: {}", raw));
    }
    let inner = s[1..s.len() - 1].trim();
    if inner.is_empty() {
        return Ok(Vec::new());
    }
    let mut tags = Vec::new();
    for part in inner.split(',') {
        let val = unquote(part);
        if !val.is_empty() {
            tags.push(val);
        }
    }
    Ok(tags)
}

fn parse_frontmatter(path: &Path, content: &str) -> Result<(Frontmatter, String), String> {
    let normalized = content.replace("\r\n", "\n");
    let lines: Vec<&str> = normalized.lines().collect();

    if lines.first().map(|l| l.trim()) != Some("---") {
        return Err(format!(
            "{}: missing opening YAML frontmatter '---' on line 1",
            path.display()
        ));
    }

    let mut end_idx = None;
    for (idx, line) in lines.iter().enumerate().skip(1) {
        if line.trim() == "---" {
            end_idx = Some(idx);
            break;
        }
    }
    let end_idx = end_idx.ok_or_else(|| {
        format!(
            "{}: missing closing YAML frontmatter '---'",
            path.display()
        )
    })?;

    let mut kv: HashMap<String, String> = HashMap::new();
    let mut block_tags: Vec<String> = Vec::new();
    let mut in_tags_list = false;

    for line in &lines[1..end_idx] {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        if in_tags_list && trimmed.starts_with("- ") {
            let item = unquote(trimmed.trim_start_matches("- "));
            if !item.is_empty() {
                block_tags.push(item);
            }
            continue;
        }
        in_tags_list = false;

        let colon = trimmed
            .find(':')
            .ok_or_else(|| format!("{}: invalid frontmatter line '{}'", path.display(), trimmed))?;
        let key = trimmed[..colon].trim().to_string();
        let val_raw = strip_inline_comment(&trimmed[colon + 1..]).trim();
        if key == "tags" && val_raw.is_empty() {
            in_tags_list = true;
            continue;
        }
        kv.insert(key, val_raw.to_string());
    }

    let req_str = |key: &str| -> Result<String, String> {
        kv.get(key)
            .map(|v| unquote(v))
            .filter(|v| !v.is_empty())
            .ok_or_else(|| format!("{}: missing required frontmatter key '{}'", path.display(), key))
    };

    let visibility = req_str("visibility")?;
    if visibility != "public" {
        return Err(format!(
            "{}: REFUSED TO INDEX — visibility must be \"public\" (got \"{}\")",
            path.display(),
            visibility
        ));
    }

    let tags = if !block_tags.is_empty() {
        block_tags
    } else if let Some(raw_tags) = kv.get("tags") {
        parse_inline_tags(raw_tags)
            .map_err(|e| format!("{}: {}", path.display(), e))?
    } else {
        return Err(format!("{}: missing required frontmatter key 'tags'", path.display()));
    };

    let priority_raw = req_str("priority")?;
    let priority: f32 = priority_raw.parse().map_err(|_| {
        format!(
            "{}: invalid priority '{}' (expected positive number)",
            path.display(),
            priority_raw
        )
    })?;
    if !priority.is_finite() || priority <= 0.0 {
        return Err(format!(
            "{}: priority must be finite and > 0 (got {})",
            path.display(),
            priority
        ));
    }

    let fm = Frontmatter {
        id: req_str("id")?,
        title: req_str("title")?,
        category: req_str("category")?,
        tags,
        source_label: req_str("source_label")?,
        source_url: req_str("source_url")?,
        updated_at: req_str("updated_at")?,
        visibility,
        priority,
    };

    let body = lines[end_idx + 1..].join("\n").trim().to_string();
    Ok((fm, body))
}

fn count_words(s: &str) -> usize {
    s.split_whitespace().count()
}

fn is_fence_delimiter(trimmed: &str) -> bool {
    trimmed.starts_with("```") || trimmed.starts_with("~~~")
}

/// Splits Markdown into atomic blocks while preserving section headings and
/// guaranteeing fenced code blocks are never broken apart.
fn parse_markdown_blocks(body: &str, doc_title: &str) -> Vec<MdBlock> {
    let mut blocks = Vec::new();
    let mut current_h2 = doc_title.to_string();
    let mut current_heading = doc_title.to_string();

    let mut pending_heading_lines: Vec<String> = Vec::new();
    let mut pending_starts_h2 = false;
    let mut para_lines: Vec<String> = Vec::new();
    let mut code_lines: Vec<String> = Vec::new();
    let mut in_code = false;

    let flush_para = |para_lines: &mut Vec<String>,
                      pending_heading_lines: &mut Vec<String>,
                      pending_starts_h2: &mut bool,
                      current_heading: &str,
                      blocks: &mut Vec<MdBlock>| {
        if para_lines.is_empty() {
            return;
        }
        let mut combined = String::new();
        if !pending_heading_lines.is_empty() {
            combined.push_str(&pending_heading_lines.join("\n"));
            combined.push_str("\n\n");
            pending_heading_lines.clear();
        }
        combined.push_str(&para_lines.join("\n"));
        para_lines.clear();

        let text = combined.trim().to_string();
        if !text.is_empty() {
            let words = count_words(&text);
            blocks.push(MdBlock {
                text,
                words,
                is_code: false,
                starts_h2: *pending_starts_h2,
                section_heading: current_heading.to_string(),
            });
        }
        *pending_starts_h2 = false;
    };

    for raw_line in body.lines() {
        let trimmed = raw_line.trim();

        if in_code {
            code_lines.push(raw_line.to_string());
            if is_fence_delimiter(trimmed) {
                in_code = false;
                let mut combined = String::new();
                if !pending_heading_lines.is_empty() {
                    combined.push_str(&pending_heading_lines.join("\n"));
                    combined.push_str("\n\n");
                    pending_heading_lines.clear();
                }
                combined.push_str(&code_lines.join("\n"));
                code_lines.clear();

                let text = combined.trim().to_string();
                let words = count_words(&text);
                blocks.push(MdBlock {
                    text,
                    words,
                    is_code: true,
                    starts_h2: pending_starts_h2,
                    section_heading: current_heading.clone(),
                });
                pending_starts_h2 = false;
            }
            continue;
        }

        if is_fence_delimiter(trimmed) {
            flush_para(
                &mut para_lines,
                &mut pending_heading_lines,
                &mut pending_starts_h2,
                &current_heading,
                &mut blocks,
            );
            in_code = true;
            code_lines.push(raw_line.to_string());
            continue;
        }

        if trimmed.is_empty() {
            flush_para(
                &mut para_lines,
                &mut pending_heading_lines,
                &mut pending_starts_h2,
                &current_heading,
                &mut blocks,
            );
            continue;
        }

        if trimmed.starts_with('#') {
            flush_para(
                &mut para_lines,
                &mut pending_heading_lines,
                &mut pending_starts_h2,
                &current_heading,
                &mut blocks,
            );

            let heading_text = trimmed.trim_start_matches('#').trim();
            if trimmed.starts_with("## ") {
                current_h2 = heading_text.to_string();
                current_heading = current_h2.clone();
                pending_starts_h2 = true;
            } else if trimmed.starts_with("### ") {
                current_heading = format!("{} — {}", current_h2, heading_text);
            } else if trimmed.starts_with("# ") {
                if current_h2 == doc_title {
                    current_heading = heading_text.to_string();
                }
            }
            pending_heading_lines.push(raw_line.to_string());
            continue;
        }

        para_lines.push(raw_line.to_string());
    }

    // Flush any remaining content (including unclosed code fence safeguard).
    if in_code && !code_lines.is_empty() {
        let mut combined = String::new();
        if !pending_heading_lines.is_empty() {
            combined.push_str(&pending_heading_lines.join("\n"));
            combined.push_str("\n\n");
            pending_heading_lines.clear();
        }
        combined.push_str(&code_lines.join("\n"));
        let text = combined.trim().to_string();
        let words = count_words(&text);
        blocks.push(MdBlock {
            text,
            words,
            is_code: true,
            starts_h2: pending_starts_h2,
            section_heading: current_heading.clone(),
        });
    } else {
        flush_para(
            &mut para_lines,
            &mut pending_heading_lines,
            &mut pending_starts_h2,
            &current_heading,
            &mut blocks,
        );
    }

    blocks
}

fn extract_overlap_tail(blocks: &[MdBlock], max_words: usize) -> Option<String> {
    // Only pull overlap from trailing prose blocks (never slice into fenced code).
    let mut prose_words: Vec<&str> = Vec::new();
    for block in blocks.iter().rev() {
        if block.is_code {
            break;
        }
        let words: Vec<&str> = block.text.split_whitespace().collect();
        if prose_words.len() + words.len() >= max_words {
            let take = max_words.saturating_sub(prose_words.len());
            let start = words.len().saturating_sub(take);
            let mut slice = words[start..].to_vec();
            slice.extend(prose_words);
            prose_words = slice;
            break;
        } else {
            let mut slice = words;
            slice.extend(prose_words);
            prose_words = slice;
        }
    }
    if prose_words.is_empty() {
        None
    } else {
        Some(prose_words.join(" "))
    }
}

fn chunk_markdown(body: &str, doc_title: &str) -> Vec<ChunkDraft> {
    let blocks = parse_markdown_blocks(body, doc_title);
    if blocks.is_empty() {
        return Vec::new();
    }

    let mut chunks: Vec<ChunkDraft> = Vec::new();
    let mut cur_blocks: Vec<MdBlock> = Vec::new();
    let mut cur_words: usize = 0;
    let mut cur_heading = blocks[0].section_heading.clone();
    let mut overlap_prefix: Option<String> = None;

    let finalize_chunk = |cur_blocks: &mut Vec<MdBlock>,
                          cur_words: &mut usize,
                          cur_heading: &str,
                          overlap_prefix: &mut Option<String>,
                          chunks: &mut Vec<ChunkDraft>,
                          keep_overlap: bool| {
        if cur_blocks.is_empty() {
            return;
        }
        let mut parts: Vec<String> = Vec::new();
        if let Some(prefix) = overlap_prefix.take() {
            parts.push(prefix);
        }
        for b in cur_blocks.iter() {
            parts.push(b.text.clone());
        }
        let content = parts.join("\n\n").trim().to_string();
        if !content.is_empty() {
            chunks.push(ChunkDraft {
                section_heading: cur_heading.to_string(),
                content,
            });
        }

        if keep_overlap {
            *overlap_prefix = extract_overlap_tail(cur_blocks, OVERLAP_WORDS);
        } else {
            *overlap_prefix = None;
        }
        cur_blocks.clear();
        *cur_words = 0;
    };

    for block in blocks {
        let should_flush_for_h2 =
            block.starts_h2 && cur_words >= SECTION_FLUSH_MIN_WORDS && !cur_blocks.is_empty();
        let should_flush_for_size = !cur_blocks.is_empty()
            && (cur_words + block.words > MAX_WORDS
                || (cur_words >= TARGET_WORDS && !block.is_code));

        if should_flush_for_h2 {
            finalize_chunk(
                &mut cur_blocks,
                &mut cur_words,
                &cur_heading,
                &mut overlap_prefix,
                &mut chunks,
                false,
            );
            cur_heading = block.section_heading.clone();
        } else if should_flush_for_size {
            let same_section = !block.starts_h2;
            finalize_chunk(
                &mut cur_blocks,
                &mut cur_words,
                &cur_heading,
                &mut overlap_prefix,
                &mut chunks,
                same_section,
            );
            cur_heading = block.section_heading.clone();
        } else if cur_blocks.is_empty() {
            cur_heading = block.section_heading.clone();
        }

        cur_words += block.words;
        cur_blocks.push(block);
    }

    finalize_chunk(
        &mut cur_blocks,
        &mut cur_words,
        &cur_heading,
        &mut overlap_prefix,
        &mut chunks,
        false,
    );

    chunks
}

fn fetch_gemini_embedding(
    agent: &ureq::Agent,
    api_key: &str,
    title: &str,
    text: &str,
) -> Result<Vec<f32>, String> {
    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{}:embedContent",
        EMBEDDING_MODEL
    );

    let payload = serde_json::json!({
        "model": format!("models/{}", EMBEDDING_MODEL),
        "taskType": "RETRIEVAL_DOCUMENT",
        "title": title,
        "outputDimensionality": EMBEDDING_DIM,
        "content": {
            "parts": [{ "text": text }]
        }
    });

    let mut last_err = String::new();
    for attempt in 1..=3 {
        let res = agent
            .post(&url)
            .set("Content-Type", "application/json")
            .set("x-goog-api-key", api_key)
            .send_json(payload.clone());

        match res {
            Ok(resp) => {
                let parsed: GeminiEmbedResponse = resp
                    .into_json()
                    .map_err(|e| format!("failed to parse Gemini embedding JSON: {}", e))?;
                if parsed.embedding.values.len() != EMBEDDING_DIM {
                    return Err(format!(
                        "unexpected Gemini embedding dimension: got {}, expected {}",
                        parsed.embedding.values.len(),
                        EMBEDDING_DIM
                    ));
                }
                return Ok(parsed.embedding.values);
            }
            Err(ureq::Error::Status(code, resp)) => {
                let body = resp.into_string().unwrap_or_default();
                last_err = format!("Gemini API HTTP {}: {}", code, body);
                if (code == 429 || code >= 500) && attempt < 3 {
                    thread::sleep(Duration::from_millis(500 * attempt as u64));
                    continue;
                }
                return Err(last_err);
            }
            Err(ureq::Error::Transport(t)) => {
                last_err = format!("Gemini API transport error: {}", t);
                if attempt < 3 {
                    thread::sleep(Duration::from_millis(500 * attempt as u64));
                    continue;
                }
                return Err(last_err);
            }
        }
    }

    Err(last_err)
}

/// Formats current UTC timestamp as ISO-8601 `YYYY-MM-DDTHH:MM:SSZ` without external crates.
fn utc_iso8601_now() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    let hour = rem / 3600;
    let minute = (rem % 3600) / 60;
    let second = rem % 60;

    // Howard Hinnant civil-from-days algorithm (epoch 1970-01-01).
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = y + if month <= 2 { 1 } else { 0 };

    format!(
        "{:04}-{:02}-{:02}T{:02}:{:02}:{:02}Z",
        year, month, day, hour, minute, second
    )
}

fn run() -> Result<(), String> {
    let args = parse_args()?;
    let files = collect_markdown_files(&args.input)?;
    if files.is_empty() {
        return Err(format!("no markdown files found in {}", args.input.display()));
    }

    let api_key = env::var("GEMINI_API_KEY")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());

    let use_embeddings = !args.bm25_only && api_key.is_some();
    if args.bm25_only {
        println!("[rag-indexer] --bm25-only flag enabled; building pure BM25 binary index.");
    } else if api_key.is_none() {
        println!(
            "[rag-indexer] GEMINI_API_KEY is unset; falling back cleanly to BM25-only binary index."
        );
    } else {
        println!(
            "[rag-indexer] GEMINI_API_KEY detected; building Hybrid BM25 + Int8 Dense ({} {}d) index.",
            EMBEDDING_MODEL, EMBEDDING_DIM
        );
    }

    let agent = ureq::AgentBuilder::new()
        .timeout(Duration::from_secs(30))
        .build();

    let mut seen_ids: HashSet<String> = HashSet::new();
    let mut raw_chunks: Vec<RawChunkInput> = Vec::new();
    let mut manifest_docs: Vec<ManifestDocument> = Vec::new();

    for path in &files {
        let content = fs::read_to_string(path)
            .map_err(|e| format!("failed to read {}: {}", path.display(), e))?;
        let (fm, body) = parse_frontmatter(path, &content)?;

        if !seen_ids.insert(fm.id.clone()) {
            return Err(format!(
                "{}: duplicate document id '{}'",
                path.display(),
                fm.id
            ));
        }

        let drafts = chunk_markdown(&body, &fm.title);
        if drafts.is_empty() {
            return Err(format!("{}: produced 0 chunks", path.display()));
        }

        manifest_docs.push(ManifestDocument {
            id: fm.id.clone(),
            title: fm.title.clone(),
            category: fm.category.clone(),
            source_label: fm.source_label.clone(),
            source_url: fm.source_url.clone(),
            updated_at: fm.updated_at.clone(),
            priority: fm.priority,
            chunk_count: drafts.len(),
        });

        for (idx, draft) in drafts.into_iter().enumerate() {
            let chunk_id = format!("{}#c{:02}", fm.id, idx + 1);
            let vector = if use_embeddings {
                let key = api_key.as_deref().unwrap_or("");
                let embed_title = format!("{} — {}", fm.title, draft.section_heading);
                let embed_text = format!(
                    "Title: {}\nSection: {}\nTags: {}\n\n{}",
                    fm.title,
                    draft.section_heading,
                    fm.tags.join(", "),
                    draft.content
                );
                let vec = fetch_gemini_embedding(&agent, key, &embed_title, &embed_text)?;
                Some(vec)
            } else {
                None
            };

            raw_chunks.push(RawChunkInput {
                chunk_id,
                doc_id: fm.id.clone(),
                title: fm.title.clone(),
                category: fm.category.clone(),
                source_label: fm.source_label.clone(),
                source_url: fm.source_url.clone(),
                priority: fm.priority,
                tags: fm.tags.clone(),
                section_heading: draft.section_heading,
                content: draft.content,
                vector,
            });
        }
    }

    let index = RagIndex::from_raw_chunks(raw_chunks)
        .map_err(|e| format!("failed building RagIndex: {}", e))?;
    let encoded = index.encode();

    if let Some(parent) = args.output.parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("failed creating {}: {}", parent.display(), e))?;
        }
    }
    fs::write(&args.output, &encoded)
        .map_err(|e| format!("failed writing {}: {}", args.output.display(), e))?;

    let manifest = IndexManifest {
        format_version: FORMAT_VERSION,
        magic: String::from_utf8_lossy(MAGIC).to_string(),
        built_at: utc_iso8601_now(),
        mode: if index.has_vectors() {
            "hybrid".to_string()
        } else {
            "bm25".to_string()
        },
        embedding_model: if index.has_vectors() {
            Some(EMBEDDING_MODEL.to_string())
        } else {
            None
        },
        embedding_dim: index.embedding_dim,
        doc_count: manifest_docs.len(),
        chunk_count: index.chunks.len(),
        vocab_size: index.vocab.len(),
        avg_doc_len: index.avg_doc_len,
        index_size_bytes: encoded.len(),
        documents: manifest_docs,
    };

    if let Some(parent) = args.manifest.parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("failed creating {}: {}", parent.display(), e))?;
        }
    }
    let manifest_json = serde_json::to_string_pretty(&manifest)
        .map_err(|e| format!("failed serializing manifest JSON: {}", e))?;
    fs::write(&args.manifest, format!("{}\n", manifest_json))
        .map_err(|e| format!("failed writing {}: {}", args.manifest.display(), e))?;

    println!(
        "[rag-indexer] Wrote {} ({:.1} KB) — {} docs, {} chunks, {} vocab terms, mode={}",
        args.output.display(),
        (encoded.len() as f64) / 1024.0,
        manifest.doc_count,
        manifest.chunk_count,
        manifest.vocab_size,
        manifest.mode
    );
    Ok(())
}

fn main() {
    if let Err(err) = run() {
        eprintln!("[rag-indexer] ERROR: {}", err);
        process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_non_public_visibility() {
        let md = r#"---
id: "secret-doc"
title: "Private Note"
category: "profile"
tags: ["private"]
source_label: "Internal"
source_url: "https://example.com"
updated_at: "2026-12-18"
visibility: "private"
priority: 1.0
---

Private content
"#;
        let err = parse_frontmatter(Path::new("secret.md"), md).unwrap_err();
        assert!(err.contains("visibility must be \"public\""));
    }

    #[test]
    fn chunker_never_splits_fenced_code_blocks() {
        let mut md = String::from("## Overview\n\n");
        for _ in 0..80 {
            md.push_str("backend architecture prisma ledger accounting ");
        }
        md.push_str("\n\n## Code Highlight\n\n```ts\n");
        for i in 0..120 {
            md.push_str(&format!("const line_{} = computeValue({});\n", i, i));
        }
        md.push_str("```\n\nTrailing summary paragraph.\n");

        let chunks = chunk_markdown(&md, "Test Doc");
        assert!(chunks.len() >= 2);
        for chunk in &chunks {
            let fence_count = chunk
                .content
                .lines()
                .filter(|l| l.trim().starts_with("```"))
                .count();
            assert_eq!(
                fence_count % 2,
                0,
                "unbalanced code fence inside chunk:\n{}",
                chunk.content
            );
        }
    }
}
