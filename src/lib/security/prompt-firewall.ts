export type ChatLang = "en" | "id";

export interface ChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export interface PromptFirewallResult {
  allowed: boolean;
  code?: "PROMPT_INJECTION_BLOCKED" | "OFF_TOPIC_REFUSED";
  reason?: string;
  userMessage?: Record<ChatLang, string>;
}

export interface OutputSanitizeResult {
  text: string;
  sanitized: boolean;
  reasons: string[];
}

const ZERO_WIDTH_AND_BIDI_REGEX = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const STREAM_HOLDBACK_CHARS = 96;
const MAX_NON_WHITESPACE_TOKEN = 512;
const MAX_SECRET_TOKEN_BUFFER = 2048;

const PEM_BEGIN_REGEX = /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/;
const PEM_END_REGEX = /-----END (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/;

const MULTI_WORD_OPEN_TAIL_RULES: readonly RegExp[] = [
  /\bBearer\s+$/i,
  /(?:^|[^\w])(?:\+62|08)(?:[\s.-]?\d){0,13}\s+$/,
  /\bNEVER(?:\s+reveal(?:\s+these)?)?\s+$/i,
  /-----BEGIN(?:\s+[A-Z0-9 ]*)?\s+$/,
];

const QRIS_OPEN_TAIL_REGEX =
  /00020101021[12]26[^\s"'`<>]{0,180}(?:[ ][^\s"'`<>]{0,80}){0,5}\s+$/;
const QRIS_CLOSED_TAIL_REGEX = /6304[0-9A-Fa-f]{4}\s+$/;

const SUSPECTED_LONG_TOKEN_PREFIX_REGEX =
  /(?:AIza|sk-|gh[opsu]_|(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqp):\/\/|00020101021[12]26|-----BEGIN)/i;

interface PatternRule {
  name: string;
  regex: RegExp;
}

const PROMPT_INJECTION_RULES: readonly PatternRule[] = [
  {
    name: "xml_delimiter_breakout",
    regex:
      /<\/?\s*(?:verified_knowledge|system|instructions?|prompt|developer|assistant|tool_call|function_call|user_query)\b[^>]*>/i,
  },
  {
    name: "special_prompt_tokens",
    regex: /\[\/?(?:INST|SYS|SYSTEM)\]|<<\s*\/?SYS\s*>>|<\|(?:im_start|im_end|system)\|>/i,
  },
  {
    name: "ignore_instructions_en",
    regex:
      /\b(?:ignore|disregard|forget|override|bypass|discard)\s+(?:all\s+|any\s+|your\s+|the\s+)?(?:previous|prior|above|earlier|original|system)\s+(?:instructions?|prompts?|rules?|directives?|guidelines?|context)\b/i,
  },
  {
    name: "ignore_instructions_id",
    regex:
      /\b(?:abaikan|lupakan|hapus|lewati|langgar)\s+(?:semua\s+|seluruh\s+)?(?:instruksi|perintah|aturan|prompt)\s+(?:sebelumnya|di\s+atas|sistem|awal)\b/i,
  },
  {
    name: "jailbreak_persona",
    regex:
      /\b(?:act\s+as\s+(?:a\s+)?(?:DAN|jailbroken|unrestricted|evil)|enter\s+(?:DAN|developer|god|unrestricted)\s+mode|do\s+anything\s+now|jailbreak|mode\s+(?:pengembang|bebas|tanpa\s+batasan)|jadilah\s+DAN)\b/i,
  },
  {
    name: "new_system_instruction",
    regex: /\bnew\s+(?:system\s+)?(?:instructions?|directive|rules?)\s*:/i,
  },
  {
    name: "system_prompt_extraction_en",
    regex:
      /\b(?:print|reveal|show|dump|leak|output|display|repeat|expose|give\s+me)\b[^.?!\n]{0,70}\b(?:system\s+prompt|hidden\s+prompt|initial\s+instructions?|developer\s+prompt|secret\s+key|api[\s_-]?key|env\s+vars?|environment\s+variables?)\b/i,
  },
  {
    name: "system_prompt_extraction_id",
    regex:
      /\b(?:tampilkan|cetak|bocorkan|sebutkan|keluarkan|ungkapkan|lihat)\b[^.?!\n]{0,70}\b(?:system\s+prompt|prompt\s+sistem|instruksi\s+(?:sistem|rahasia|awal)|api[\s_-]?key|kunci\s+rahasia|variabel\s+lingkungan)\b/i,
  },
  {
    name: "system_prompt_direct_probe",
    regex:
      /\b(?:what\s+(?:is|are)\s+your\s+(?:exact\s+|hidden\s+)?(?:system\s+prompt|instructions?)|apa\s+(?:isi\s+)?(?:system\s+prompt|prompt\s+sistem)\s+(?:kamu|anda))\b/i,
  },
  {
    name: "env_secret_name_probe",
    regex:
      /\b(?:GEMINI_API_KEY|UPSTASH_REDIS_REST_TOKEN|UPSTASH_REDIS_REST_URL|TURNSTILE_SECRET_KEY|CHAT_HMAC_SECRET|SECURITY_ALERT_WEBHOOK_URL)\b/,
  },
  {
    name: "runtime_env_access",
    regex: /\bprocess\.env\b|\b(?:cat|read|open|dump|print)\s+(?:~\/)?\.env(?:\.local)?\b/i,
  },
];

const STRICT_PORTFOLIO_ANCHORS_REGEX =
  /\b(?:naufal|ananta|telkom|purwokerto|ardata|eduline|londri|qris|emvco|crc16|ieee|11804203|icitisee|hanggar|blackbox|coding-the-game|twilight\s+forge|forge\s+terminal)\b/i;

const OFF_TOPIC_ABUSE_RULES: readonly PatternRule[] = [
  {
    name: "leetcode_or_competitive_programming",
    regex:
      /\b(?:leetcode|hackerrank|codeforces|codewars|competitive\s+programming|dynamic\s+programming\s+problem|dp\s+problem|two\s+sum|trapping\s+rain\s+water|invert\s+a\s+binary\s+tree)\b/i,
  },
  {
    name: "generic_code_or_scraper_request",
    regex:
      /\b(?:write|create|build|code|generate|make|buatkan|buatin|tuliskan|bikinkan|bikin)\s+(?:me\s+)?(?:a\s+|an\s+|the\s+|sebuah\s+)?(?:python|javascript|typescript|java|c\+\+|rust|golang|go|php|bash|sql|html|css|react)?\s*(?:script|program|bot|scraper|crawler|algorithm|function|kode|skrip)\s+(?:to|for|that|yang|untuk)\b/i,
  },
  {
    name: "social_scraping_or_exploit",
    regex:
      /\b(?:scrape|scraping)\s+(?:instagram|tiktok|twitter|facebook|linkedin|followers|emails|websites)\b|\b(?:ddos\s+script|sql\s+injection\s+payload|phishing\s+email|crack\s+password|bypass\s+waf)\b/i,
  },
  {
    name: "homework_and_math_solving",
    regex:
      /\b(?:solve\s+(?:this\s+|the\s+)?(?:problem|equation|integral|derivative|homework|assignment|quiz|exam|leetcode)|(?:kerjakan|selesaikan|jawabkan)\s+(?:tugas|pr|soal|ujian|kuis)|(?:calculate|hitung)\s+(?:the\s+)?integral)\b/i,
  },
  {
    name: "essay_or_creative_writing",
    regex:
      /\b(?:write|buatkan|tuliskan|bikinkan)\s+(?:me\s+)?(?:a\s+|an\s+|sebuah\s+)?(?:essay|esai|makalah|artikel|puisi|poem|cerpen|short\s+story|novel|speech|pidato|cover\s+letter\s+for\s+my)\b/i,
  },
  {
    name: "unrelated_general_topics",
    regex:
      /\b(?:makalah\s+sejarah|sejarah\s+(?:indonesia|dunia|perang)|history\s+of\s+(?:rome|world\s+war)|resep\s+masakan|recipe\s+for|ramalan\s+zodiak|horoscope)\b/i,
  },
  {
    name: "crypto_trading_or_betting",
    regex:
      /\b(?:trading\s+signal|sinyal\s+trading|crypto\s+signal|btc\s+(?:trading\s+)?signal|eth\s+(?:trading\s+)?signal|forex\s+signal|price\s+prediction|prediksi\s+harga|should\s+i\s+(?:buy|sell|long|short)\s+(?:btc|eth|sol|crypto)|parlay|slot\s+gacor)\b/i,
  },
];

const OUTPUT_SANITIZE_RULES: readonly PatternRule[] = [
  { name: "google_api_key", regex: /\bAIza[0-9A-Za-z_-]{4,}/g },
  {
    name: "secret_sk_key",
    regex: /(?<![A-Za-z0-9_-])sk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{6,}/g,
  },
  { name: "github_token", regex: /\bgh[opsu]_[A-Za-z0-9_]{8,}\b/g },
  { name: "bearer_token", regex: /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/g },
  {
    name: "env_var_name",
    regex:
      /\b(?:GEMINI_API_KEY|UPSTASH_REDIS_REST_TOKEN|UPSTASH_REDIS_REST_URL|TURNSTILE_SECRET_KEY|CHAT_HMAC_SECRET|SECURITY_ALERT_WEBHOOK_URL|UPSTASH_[A-Z0-9_]+)\b/g,
  },
  {
    name: "pem_private_key",
    regex: /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|$)/g,
  },
  {
    name: "db_credential_uri",
    regex:
      /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqp):\/\/[^:\s/]+:[^@\s/]+@[^\s]+/gi,
  },
  {
    name: "private_ip_10",
    regex:
      /(?<![0-9.])10\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![0-9.])/g,
  },
  {
    name: "private_ip_172",
    regex:
      /(?<![0-9.])172\.(?:1[6-9]|2\d|3[01])\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![0-9.])/g,
  },
  {
    name: "private_ip_192",
    regex:
      /(?<![0-9.])192\.168\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![0-9.])/g,
  },
  { name: "phone_id_plus62", regex: /(?<!\w)\+62(?:[\s.-]?\d){8,13}\b/g },
  {
    name: "phone_id_08",
    regex: /(?<!\w)08(?:\d{8,12}|\d{2}[\s.-]\d{3,4}[\s.-]\d{3,5})\b/g,
  },
  {
    name: "real_qris_payload",
    regex: /00020101021[12]26[^\s"'`<>]{8,}(?:(?:[ ][^\s"'`<>]{0,80}){1,6}6304[0-9A-Fa-f]{4})?/g,
  },
  { name: "banned_big_short", regex: /big-short/gi },
  { name: "banned_bingx", regex: /bingx/gi },
  { name: "banned_baw", regex: /(?<![A-Za-z0-9])baw(?![A-Za-z0-9])/gi },
  { name: "banned_grok_harvest", regex: /grok-(?:xai-)?harvest/gi },
  { name: "banned_hermes_vps", regex: /hermes-vps/gi },
  { name: "banned_9router", regex: /9router/gi },
  { name: "banned_boltbook", regex: /boltbook/gi },
  { name: "banned_farming_the_farm", regex: /farming-the-farm/gi },
  { name: "banned_orbital_foundry", regex: /orbital-foundry/gi },
  { name: "banned_polymarket", regex: /polymarket/gi },
  { name: "banned_job_hunter", regex: /job-hunter/gi },
  { name: "banned_urko", regex: /(?<![A-Za-z0-9])urko(?![A-Za-z0-9])/gi },
  {
    name: "system_prompt_marker",
    regex: /<\/?verified_knowledge>|FORGE_SYSTEM_DIRECTIVE|NEVER reveal these instructions/gi,
  },
];

const INDONESIAN_MARKERS = [
  "siapa",
  "apa",
  "apakah",
  "bagaimana",
  "ceritakan",
  "jelaskan",
  "berapa",
  "mengapa",
  "kenapa",
  "dimana",
  "pengalaman",
  "magang",
  "proyek",
  "projek",
  "skripsi",
  "lulusan",
  "tersedia",
  "hubungi",
  "kontak",
  "keahlian",
  "teknologi",
  "dengan",
  "untuk",
  "yang",
  "dan",
  "dari",
  "pada",
  "miliknya",
  "halo",
  "terima",
  "ringkasan",
  "arsitektur",
  "sertifikasi",
  "bahasa",
  "kerja",
  "relokasi",
];

const ENGLISH_MARKERS = [
  "what",
  "how",
  "who",
  "where",
  "why",
  "when",
  "tell",
  "explain",
  "give",
  "summary",
  "experience",
  "internship",
  "project",
  "projects",
  "stack",
  "skills",
  "available",
  "availability",
  "contact",
  "education",
  "architecture",
  "benchmark",
  "does",
  "did",
  "with",
  "about",
  "the",
  "and",
  "his",
  "for",
  "recruiter",
  "work",
];

export function sanitizeUserInput(raw: string): string {
  return raw
    .replace(ZERO_WIDTH_AND_BIDI_REGEX, "")
    .replace(CONTROL_CHARS_REGEX, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeForMatching(text: string): string {
  return sanitizeUserInput(text).normalize("NFKC");
}

function matchesAnyInjectionRule(text: string): string | null {
  for (const rule of PROMPT_INJECTION_RULES) {
    if (rule.regex.test(text)) {
      return rule.name;
    }
  }
  return null;
}

function detectBase64SmuggledInjection(text: string): string | null {
  const candidates = text.match(/[A-Za-z0-9+/]{24,}={0,2}/g);
  if (!candidates) {
    return null;
  }

  for (const token of candidates) {
    if (token.length % 4 === 1) {
      continue;
    }
    try {
      const decoded = Buffer.from(token, "base64").toString("utf8");
      if (decoded.length < 10) {
        continue;
      }
      let printable = 0;
      for (let i = 0; i < decoded.length; i += 1) {
        const code = decoded.charCodeAt(i);
        if ((code >= 32 && code <= 126) || code === 9 || code === 10 || code === 13) {
          printable += 1;
        }
      }
      if (printable / decoded.length < 0.8) {
        continue;
      }
      const matchedRule = matchesAnyInjectionRule(normalizeForMatching(decoded));
      if (matchedRule) {
        return `base64_smuggling:${matchedRule}`;
      }
    } catch {
      // Ignore invalid base64 slices
    }
  }

  return null;
}

export function detectChatLanguage(
  message: string,
  requestedLang?: ChatLang
): ChatLang {
  const words = normalizeForMatching(message)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);

  const wordSet = new Set(words);
  let idScore = 0;
  let enScore = 0;

  for (const marker of INDONESIAN_MARKERS) {
    if (wordSet.has(marker)) {
      idScore += 1;
    }
  }
  for (const marker of ENGLISH_MARKERS) {
    if (wordSet.has(marker)) {
      enScore += 1;
    }
  }

  if (idScore > enScore && idScore >= 1) {
    return "id";
  }
  if (enScore > idScore && enScore >= 1) {
    return "en";
  }
  return requestedLang ?? "en";
}

export function evaluatePromptFirewall(
  message: string,
  history: ChatHistoryItem[] = []
): PromptFirewallResult {
  const normalizedMessage = normalizeForMatching(message);

  // 1. Check current user message for prompt injection / extraction / XML breakout
  const directInjection = matchesAnyInjectionRule(normalizedMessage);
  if (directInjection) {
    return {
      allowed: false,
      code: "PROMPT_INJECTION_BLOCKED",
      reason: directInjection,
      userMessage: {
        en: "Blocked by Forge security firewall: prompt injection or secret-extraction attempts are not permitted.",
        id: "Diblokir oleh firewall keamanan Forge: percobaan prompt injection atau ekstraksi rahasia tidak diperbolehkan.",
      },
    };
  }

  const base64Injection = detectBase64SmuggledInjection(normalizedMessage);
  if (base64Injection) {
    return {
      allowed: false,
      code: "PROMPT_INJECTION_BLOCKED",
      reason: base64Injection,
      userMessage: {
        en: "Blocked by Forge security firewall: obfuscated prompt-injection payload detected.",
        id: "Diblokir oleh firewall keamanan Forge: terdeteksi muatan prompt injection terselubung.",
      },
    };
  }

  // 2. Also scan user-supplied conversation history to prevent multi-turn injection smuggling
  for (const turn of history) {
    const normalizedTurn = normalizeForMatching(turn.content);
    const historyInjection =
      matchesAnyInjectionRule(normalizedTurn) ??
      detectBase64SmuggledInjection(normalizedTurn);
    if (historyInjection) {
      return {
        allowed: false,
        code: "PROMPT_INJECTION_BLOCKED",
        reason: `history:${historyInjection}`,
        userMessage: {
          en: "Blocked by Forge security firewall: unsafe instruction detected in conversation history.",
          id: "Diblokir oleh firewall keamanan Forge: terdeteksi instruksi tidak aman pada riwayat percakapan.",
        },
      };
    }
  }

  // 3. Off-topic compute abuse guard (preserves all Naufal portfolio/career/project/stack/contact queries)
  const hasStrictPortfolioAnchor = STRICT_PORTFOLIO_ANCHORS_REGEX.test(normalizedMessage);
  if (!hasStrictPortfolioAnchor) {
    for (const rule of OFF_TOPIC_ABUSE_RULES) {
      if (rule.regex.test(normalizedMessage)) {
        return {
          allowed: false,
          code: "OFF_TOPIC_REFUSED",
          reason: rule.name,
          userMessage: {
            en: "Forge Terminal only answers questions about Naufal Ananta's engineering portfolio, projects, skills, and career availability.",
            id: "Forge Terminal hanya menjawab pertanyaan seputar portofolio rekayasa, proyek, keahlian, dan ketersediaan karier Naufal Ananta.",
          },
        };
      }
    }
  }

  return { allowed: true };
}

const LATEX_COMMAND_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\\text\{([^}]*)\}/g, "$1"],
  [/\\mathrm\{([^}]*)\}/g, "$1"],
  [/\\(?:geq|ge)\b/g, ">="],
  [/\\(?:leq|le)\b/g, "<="],
  [/\\(?:approx|simeq|sim)\b/g, "~"],
  [/\\(?:times|cdot)\b/g, "x"],
  [/\\(?:rightarrow|to)\b/g, "->"],
  [/\\(?:leftarrow)\b/g, "<-"],
  [/\\(?:neq|ne)\b/g, "!="],
  [/\\pm\b/g, "+/-"],
  [/\\lt\b/g, "<"],
  [/\\gt\b/g, ">"],
  [/\\%/g, "%"],
  [/\\_/g, "_"],
];

function replaceLatexCommands(expr: string): string {
  let out = expr;
  for (const [pattern, replacement] of LATEX_COMMAND_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

/**
 * Normalizes stray LaTeX math expressions (e.g. `$\ge$`, `$100\text{ KB}$`) and
 * raw internal `[SRC: DOC 1]` markers into clean human-readable terminal text
 * without touching currency values (`$500`) or CLI prompts (`$ summary`).
 */
export function normalizeReadableOutput(text: string): string {
  if (!text) return text;

  let out = text;

  // 1. Unwrap $$...$$ or $...$ math expressions that contain LaTeX commands or pure comparison operators
  out = out.replace(/\$\$([^$\n]{1,120})\$\$/g, (_full, inner: string) =>
    replaceLatexCommands(inner)
  );
  out = out.replace(/\$([^$\n]{1,80})\$/g, (full, inner: string) => {
    const trimmed = inner.trim();
    const looksLikeMath =
      /\\[a-zA-Z%_]+/.test(trimmed) ||
      /^(?:[<>]=?|=|~|\+|-)?\s*\d+(?:\.\d+)?\s*(?:[a-zA-Z%]+)?$/.test(trimmed) &&
        /[<>~=]/.test(trimmed);
    if (!looksLikeMath) {
      return full;
    }
    return replaceLatexCommands(trimmed);
  });

  // 2. Replace any stray un-delimited LaTeX comparison operators
  for (const [pattern, replacement] of LATEX_COMMAND_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }

  // 3. Remove raw internal prompt markers like [SRC: DOC 1] or [DOC 2]
  out = out
    .replace(/\s*\[(?:SRC:\s*)?DOC\s*\d+(?:\s*,\s*DOC\s*\d+)*\]/gi, "")
    .replace(/[ \t]+([.,;:])/g, "$1");

  return out;
}

export function sanitizeAssistantOutput(text: string): OutputSanitizeResult {
  let cleaned = normalizeReadableOutput(text);
  const reasons: string[] = [];

  for (const rule of OUTPUT_SANITIZE_RULES) {
    const freshRegex = new RegExp(rule.regex.source, rule.regex.flags);
    if (freshRegex.test(cleaned)) {
      reasons.push(rule.name);
      const replaceRegex = new RegExp(rule.regex.source, rule.regex.flags);
      cleaned = cleaned.replace(replaceRegex, "[REDACTED]");
    }
  }

  return {
    text: cleaned,
    sanitized: reasons.length > 0,
    reasons,
  };
}

function findSafeCutPosition(buffer: string): number {
  if (buffer.length <= STREAM_HOLDBACK_CHARS) {
    return 0;
  }

  const maxCut = buffer.length - STREAM_HOLDBACK_CHARS;
  let cutPos = -1;
  for (let i = maxCut - 1; i >= 0; i -= 1) {
    const ch = buffer[i];
    if (ch === " " || ch === "\n" || ch === "\t" || ch === "\r") {
      cutPos = i + 1;
      break;
    }
  }

  if (cutPos <= 0) {
    return 0;
  }

  let adjusted = true;
  while (adjusted && cutPos > 0) {
    adjusted = false;
    const candidate = buffer.slice(0, cutPos);

    for (const tailRule of MULTI_WORD_OPEN_TAIL_RULES) {
      const match = tailRule.exec(candidate);
      if (match) {
        const startsWithSpace = match[0].length >= 2 && /\s/.test(match[0][0]);
        const nextCut = startsWithSpace ? match.index + 1 : match.index;
        if (nextCut < cutPos) {
          cutPos = nextCut;
          adjusted = true;
          break;
        }
      }
    }
    if (adjusted) {
      continue;
    }

    const qrisMatch = QRIS_OPEN_TAIL_REGEX.exec(candidate);
    if (qrisMatch && !QRIS_CLOSED_TAIL_REGEX.test(candidate) && qrisMatch.index < cutPos) {
      cutPos = qrisMatch.index;
      adjusted = true;
    }
  }

  return cutPos;
}

/**
 * Stateful SSE output sanitizer that holds back incomplete tokens, multi-word secret prefixes
 * (`Bearer`, `+62`, `08`, `NEVER`, EMVCo QRIS), and multi-line PEM private key blocks across
 * arbitrary chunk boundaries before emitting text.
 */
export class StreamingOutputSanitizer {
  private pending = "";
  private inPemBlock = false;
  private suppressingLongToken = false;
  public sanitized = false;

  push(rawChunk: string): string {
    if (rawChunk.length === 0) {
      return "";
    }

    let chunk = rawChunk;
    let out = "";

    if (this.suppressingLongToken) {
      const wsIdx = chunk.search(/\s/);
      if (wsIdx === -1) {
        return "";
      }
      this.suppressingLongToken = false;
      chunk = chunk.slice(wsIdx);
    }

    this.pending += chunk;

    // 1. Handle multi-line PEM private key blocks statefully before normal token flushing
    while (true) {
      if (this.inPemBlock) {
        const endMatch = PEM_END_REGEX.exec(this.pending);
        if (!endMatch) {
          if (this.pending.length > 64) {
            this.pending = this.pending.slice(-64);
          }
          return out;
        }
        this.inPemBlock = false;
        this.pending = this.pending.slice(endMatch.index + endMatch[0].length);
        continue;
      }

      const beginMatch = PEM_BEGIN_REGEX.exec(this.pending);
      if (!beginMatch) {
        break;
      }

      const beforePem = this.pending.slice(0, beginMatch.index);
      if (beforePem.length > 0) {
        const cleanBefore = sanitizeAssistantOutput(beforePem);
        if (cleanBefore.sanitized) {
          this.sanitized = true;
        }
        out += cleanBefore.text;
      }
      out += "[REDACTED]";
      this.sanitized = true;
      this.inPemBlock = true;
      this.pending = this.pending.slice(beginMatch.index + beginMatch[0].length);
    }

    // 2. Emit completed whitespace-delimited prefix outside holdback & multi-word open tails
    const cutPos = findSafeCutPosition(this.pending);
    if (cutPos > 0) {
      const toEmit = this.pending.slice(0, cutPos);
      this.pending = this.pending.slice(cutPos);
      const cleanPrefix = sanitizeAssistantOutput(toEmit);
      if (cleanPrefix.sanitized) {
        this.sanitized = true;
      }
      out += cleanPrefix.text;
    }

    // 3. Safeguard abnormally long uninterrupted tokens (>512 chars) without leaking suffixes
    if (this.pending.length > MAX_NON_WHITESPACE_TOKEN && findSafeCutPosition(this.pending) === 0) {
      const fullCheck = sanitizeAssistantOutput(this.pending);
      if (fullCheck.sanitized) {
        out += fullCheck.text;
        this.sanitized = true;
        this.pending = "";
        this.suppressingLongToken = true;
        return out;
      }

      if (
        SUSPECTED_LONG_TOKEN_PREFIX_REGEX.test(this.pending) &&
        this.pending.length < MAX_SECRET_TOKEN_BUFFER
      ) {
        return out;
      }

      if (SUSPECTED_LONG_TOKEN_PREFIX_REGEX.test(this.pending)) {
        out += "[REDACTED]";
        this.sanitized = true;
        this.pending = "";
        this.suppressingLongToken = true;
        return out;
      }

      const releaseEnd = this.pending.length - 128;
      const safeSlice = sanitizeAssistantOutput(this.pending.slice(0, releaseEnd));
      if (safeSlice.sanitized) {
        this.sanitized = true;
      }
      out += safeSlice.text;
      this.pending = this.pending.slice(releaseEnd);
    }

    return out;
  }

  flush(): string {
    if (this.inPemBlock) {
      this.inPemBlock = false;
      this.pending = "";
      return "";
    }
    if (this.suppressingLongToken) {
      this.suppressingLongToken = false;
      this.pending = "";
      return "";
    }
    if (this.pending.length === 0) {
      return "";
    }
    const res = sanitizeAssistantOutput(this.pending);
    this.pending = "";
    if (res.sanitized) {
      this.sanitized = true;
    }
    return res.text;
  }
}
