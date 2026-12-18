use std::collections::BTreeMap;

/// Bilingual EN/ID synonym groups expanded at query time with a damped weight
/// so exact matches always win while cross-lingual queries retrieve accurately.
const SYNONYM_GROUPS: &[&[&str]] = &[
    &["ipk", "gpa"],
    &["skripsi", "thesis"],
    &["magang", "intern", "internship"],
    &["akrual", "accrual"],
    &["kas", "cash", "cash-in"],
    &["tersedia", "ketersediaan", "availability", "available", "hire"],
    &["kontrak", "contract"],
    &["relokasi", "relocation"],
    &["sertifikasi", "certification", "certifications"],
    &["keamanan", "security"],
    &["pembayaran", "payment", "payments"],
    &["arsitektur", "architecture", "architectural"],
    &["filosofi", "philosophy", "prinsip", "principles"],
    &["kolaborasi", "collaboration", "collaborate", "teamwork", "tim"],
    &["universitas", "university", "lulusan", "education", "pendidikan"],
    &["publikasi", "publication", "paper", "penelitian", "research"],
    &["perbandingan", "comparative", "benchmark", "benchmarks"],
    &["dinamis", "dynamic"],
    &["statis", "static"],
    &["laporan", "report", "reports", "reporting"],
    &["saldo", "balance", "deposit", "deposits"],
    &["sinkronisasi", "sync", "synchronization"],
    &["menghubungi", "hubungi", "kontak", "contact", "email"],
    &["bahasa", "language", "languages"],
    &["inggris", "english"],
    &["skor", "score", "nilai", "grade"],
    &["keahlian", "teknologi", "skills", "skill", "stack", "tech-stack"],
    &["pengalaman", "experience"],
    &["rekayasa", "engineering"],
    &["produksi", "production"],
    &["pendataan", "hanggar", "hangar", "movement", "movements"],
    &["rpl", "software"],
    &["kerja", "work", "working", "career"],
    &["ringkasan", "summary", "profil", "profile", "cv", "resume"],
    &["http2", "http/2"],
    &["postgres", "postgresql"],
    &["observability", "monitoring", "telemetry", "prometheus", "grafana"],
    &["database", "databases", "relational", "sql"],
    &["microservice", "microservices", "micro-service"],
    &["payload", "payloads"],
    &["finding", "findings", "temuan", "hasil"],
    &["crash", "force-close", "bug", "debugging"],
    &["attendance", "absensi", "spoofing", "bssid", "wifi", "wi-fi"],
    &["sandbox", "read-only", "sqlite", "sql.js"],
    &["floating-point", "float", "bigint", "drift"],
];

const STOPWORDS: &[&str] = &[
    // English grammatical stopwords
    "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with", "by",
    "from", "as", "is", "was", "are", "were", "be", "been", "being", "have", "has", "had", "do",
    "does", "did", "will", "would", "shall", "should", "can", "could", "may", "might", "must",
    "this", "that", "these", "those", "it", "its", "he", "his", "him", "she", "her", "they",
    "their", "we", "our", "you", "your", "me", "my", "what", "which", "who", "whom", "whose",
    "where", "when", "why", "how", "about", "into", "through", "during", "before", "after",
    "above", "below", "between", "under", "again", "further", "then", "once", "here", "there",
    "all", "any", "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor",
    "not", "only", "own", "same", "so", "than", "too", "very", "just", "also", "give", "tell",
    "many", "much", "vs", "using", "used",
    // Indonesian grammatical stopwords
    "yang", "dan", "di", "ke", "dari", "untuk", "pada", "dengan", "atau", "ini", "itu", "adalah",
    "sebagai", "dalam", "oleh", "akan", "telah", "sudah", "bisa", "dapat", "juga", "serta",
    "seperti", "antara", "karena", "agar", "supaya", "jika", "bila", "namun", "tetapi", "tapi",
    "bahwa", "tentang", "mengenai", "bagaimana", "apa", "apakah", "siapa", "mana", "berapa",
    "mengapa", "kenapa", "dimana", "kapan", "saja", "secara", "para", "hanya", "lebih", "paling",
    "sangat", "masih", "belum", "tidak", "bukan", "ada", "tersebut", "lain", "lainnya", "cara",
    "ceritakan", "jelaskan", "milik", "dia", "ia", "nya", "dibuat", "dikuasai", "dimiliki",
];

fn is_stopword(token: &str) -> bool {
    STOPWORDS.contains(&token)
}

fn is_pure_decimal_or_version(token: &str) -> bool {
    if !token.contains('.') || token.starts_with('.') || token.ends_with('.') {
        return false;
    }
    token.bytes().all(|b| b.is_ascii_digit() || b == b'.')
}

fn split_unit_suffix(token: &str) -> Option<(&str, &str)> {
    const UNITS: &[&str] = &["kb", "mb", "gb", "ms", "hz", "vus", "vu"];
    for unit in UNITS {
        if let Some(prefix) = token.strip_suffix(unit) {
            if !prefix.is_empty() && prefix.bytes().all(|b| b.is_ascii_digit()) {
                return Some((prefix, unit));
            }
        }
    }
    None
}

/// Strips light Indonesian enclitic suffixes (`-nya`, `-kah`, `-lah`) when the
/// remaining stem is pure ASCII alphabetic and at least 4 characters long.
fn normalize_indonesian_suffix(token: &str) -> &str {
    if !token.bytes().all(|b| b.is_ascii_alphabetic()) {
        return token;
    }
    for suffix in ["nya", "kah", "lah"] {
        if let Some(stem) = token.strip_suffix(suffix) {
            if stem.len() >= 4 {
                return stem;
            }
        }
    }
    token
}

fn extract_raw_compounds(text: &str) -> Vec<String> {
    let chars: Vec<char> = text.chars().collect();
    let len = chars.len();
    let mut out = Vec::new();
    let mut i = 0;

    while i < len {
        if !chars[i].is_alphanumeric() {
            i += 1;
            continue;
        }
        let start = i;
        i += 1;
        while i < len {
            let c = chars[i];
            if c.is_alphanumeric() {
                i += 1;
            } else if matches!(c, '.' | '-' | '_' | '/')
                && i + 1 < len
                && chars[i + 1].is_alphanumeric()
            {
                i += 1;
            } else {
                break;
            }
        }
        let raw: String = chars[start..i].iter().collect();
        out.push(raw.to_lowercase());
    }

    out
}

fn push_normalized_atom(atom: &str, out: &mut Vec<String>) {
    let norm = normalize_indonesian_suffix(atom);
    if norm.len() < 2 || is_stopword(norm) {
        return;
    }
    out.push(norm.to_string());
    if let Some((num, unit)) = split_unit_suffix(norm) {
        if num.len() >= 2 && !is_stopword(num) {
            out.push(num.to_string());
        }
        if unit.len() >= 2 && !is_stopword(unit) {
            out.push(unit.to_string());
        }
    }
}

/// Tokenizes text for indexing or query parsing.
/// Preserves technical tokens (`gRPC`, `CRC16`, `NestJS`, `Next.js`, `PostgreSQL`,
/// `11804203`, `3.52`, `473`, `EPrT`, `EMVCo`, `QRIS`, `K6`, `Pyodide`, `sql.js`, `BSSID`),
/// splits compound hyphen/dot/slash/underscore tokens, strips light EN/ID stopwords,
/// and applies light Indonesian `-nya`/`-kah`/`-lah` suffix normalization.
pub fn tokenize_document(text: &str) -> Vec<String> {
    let compounds = extract_raw_compounds(text);
    let mut tokens = Vec::with_capacity(compounds.len() * 2);

    for compound in compounds {
        if is_pure_decimal_or_version(&compound) {
            tokens.push(compound);
            continue;
        }

        let has_sep = compound
            .bytes()
            .any(|b| matches!(b, b'.' | b'-' | b'_' | b'/'));

        if !has_sep {
            push_normalized_atom(&compound, &mut tokens);
            continue;
        }

        // Preserve short/medium technical compounds (e.g. `next.js`, `sql.js`,
        // `crc16-ccitt`, `http/2`, `coding-the-game`) while avoiding long URL bloat.
        if compound.len() <= 40 && !is_stopword(&compound) {
            tokens.push(compound.clone());
        }

        for part in compound.split(['.', '-', '_', '/']) {
            if !part.is_empty() {
                push_normalized_atom(part, &mut tokens);
            }
        }
    }

    tokens
}

/// Tokenizes a user search query into weighted terms:
/// - Original query tokens receive weight `1.0`.
/// - Bilingual EN/ID synonym expansions receive weight `0.65`.
pub fn tokenize_query_weighted(query: &str) -> Vec<(String, f32)> {
    let base_tokens = tokenize_document(query);
    let mut weights: BTreeMap<String, f32> = BTreeMap::new();

    for tok in &base_tokens {
        weights.insert(tok.clone(), 1.0);
    }

    for tok in &base_tokens {
        for group in SYNONYM_GROUPS {
            if group.contains(&tok.as_str()) {
                for &syn in *group {
                    if syn != tok.as_str() {
                        weights
                            .entry(syn.to_string())
                            .and_modify(|w| {
                                if *w < 0.65 {
                                    *w = 0.65;
                                }
                            })
                            .or_insert(0.65);
                    }
                }
            }
        }
    }

    weights.into_iter().collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn preserves_technical_tokens_and_numbers() {
        let text = "gRPC CRC16-CCITT NestJS Next.js PostgreSQL #11804203 GPA 3.52 EPrT® 473 EMVCo QRIS K6 Pyodide sql.js BSSID 100KB";
        let toks = tokenize_document(text);

        for expected in [
            "grpc",
            "crc16-ccitt",
            "crc16",
            "ccitt",
            "nestjs",
            "next.js",
            "next",
            "js",
            "postgresql",
            "11804203",
            "gpa",
            "3.52",
            "eprt",
            "473",
            "emvco",
            "qris",
            "k6",
            "pyodide",
            "sql.js",
            "sql",
            "bssid",
            "100kb",
            "100",
            "kb",
        ] {
            assert!(
                toks.iter().any(|t| t == expected),
                "expected token '{}' in {:?}",
                expected,
                toks
            );
        }
    }

    #[test]
    fn normalizes_indonesian_suffixes_and_expands_bilingual_synonyms() {
        let weighted = tokenize_query_weighted(
            "Berapa IPK, nilai skripsinya, pengalaman magang, akrual kas, dan apakah tersedia kontrak relokasi?",
        );
        let map: BTreeMap<String, f32> = weighted.into_iter().collect();

        assert_eq!(map.get("ipk"), Some(&1.0));
        assert_eq!(map.get("gpa"), Some(&0.65));
        assert_eq!(map.get("skripsi"), Some(&1.0));
        assert_eq!(map.get("thesis"), Some(&0.65));
        assert_eq!(map.get("magang"), Some(&1.0));
        assert_eq!(map.get("intern"), Some(&0.65));
        assert_eq!(map.get("akrual"), Some(&1.0));
        assert_eq!(map.get("accrual"), Some(&0.65));
        assert_eq!(map.get("kas"), Some(&1.0));
        assert_eq!(map.get("cash"), Some(&0.65));
        assert_eq!(map.get("tersedia"), Some(&1.0));
        assert_eq!(map.get("availability"), Some(&0.65));
        assert_eq!(map.get("kontrak"), Some(&1.0));
        assert_eq!(map.get("contract"), Some(&0.65));
        assert_eq!(map.get("relokasi"), Some(&1.0));
        assert_eq!(map.get("relocation"), Some(&0.65));
        // Stopwords dropped
        assert!(!map.contains_key("berapa"));
        assert!(!map.contains_key("dan"));
        assert!(!map.contains_key("apakah"));
    }
}
