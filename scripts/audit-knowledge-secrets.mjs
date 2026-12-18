#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const KNOWLEDGE_DIR = path.join(REPO_ROOT, "knowledge");

const ALLOWED_CATEGORIES = new Set([
  "profile",
  "experience",
  "project",
  "architecture",
  "skills",
  "faq",
]);

const REQUIRED_FRONTMATTER_KEYS = [
  "id",
  "title",
  "category",
  "tags",
  "source_label",
  "source_url",
  "updated_at",
  "visibility",
  "priority",
];

const CONTENT_RULES = [
  // API keys, tokens, PEM blocks, credential URIs
  { name: "API_KEY_GOOGLE", regex: /\bAIza[0-9A-Za-z_-]{4,}/g },
  {
    name: "API_KEY_SK",
    regex: /(?<![A-Za-z0-9_-])sk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{6,}/g,
  },
  { name: "GITHUB_TOKEN", regex: /\bgh[opsu]_[A-Za-z0-9_]{8,}\b/g },
  { name: "BEARER_TOKEN", regex: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/g },
  {
    name: "PEM_PRIVATE_KEY",
    regex: /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/g,
  },
  {
    name: "DB_CREDENTIAL_URI",
    regex:
      /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqp):\/\/[^:\s/]+:[^@\s/]+@[^\s]+/gi,
  },

  // Private RFC1918 IPv4 addresses
  {
    name: "PRIVATE_IP_10",
    regex:
      /(?<![0-9.])10\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![0-9.])/g,
  },
  {
    name: "PRIVATE_IP_172",
    regex:
      /(?<![0-9.])172\.(?:1[6-9]|2\d|3[01])\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![0-9.])/g,
  },
  {
    name: "PRIVATE_IP_192",
    regex:
      /(?<![0-9.])192\.168\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![0-9.])/g,
  },

  // Indonesian personal phone numbers
  { name: "PHONE_ID_PLUS62", regex: /(?<!\w)\+62(?:[\s.-]?\d){8,13}\b/g },
  {
    name: "PHONE_ID_08",
    regex: /(?<!\w)08(?:\d{8,12}|\d{2}[\s.-]\d{3,4}[\s.-]\d{3,5})\b/g,
  },

  // Real EMVCo QRIS merchant payloads
  { name: "REAL_QRIS_PAYLOAD", regex: /00020101021[12]26[0-9A-Za-z]{8,}/g },

  // Banned keywords (Gate 1 privacy & exclusion policy)
  { name: "BANNED_KEYWORD_BIG_SHORT", regex: /big-short/gi },
  { name: "BANNED_KEYWORD_BINGX", regex: /bingx/gi },
  { name: "BANNED_KEYWORD_BAW", regex: /(?<![A-Za-z0-9])baw(?![A-Za-z0-9])/gi },
  { name: "BANNED_KEYWORD_GROK_HARVEST", regex: /grok-harvest/gi },
  { name: "BANNED_KEYWORD_GROK_XAI_HARVEST", regex: /grok-xai-harvest/gi },
  { name: "BANNED_KEYWORD_HERMES_VPS", regex: /hermes-vps/gi },
  { name: "BANNED_KEYWORD_WALLET", regex: /wallet/gi },
  { name: "BANNED_KEYWORD_BOLTBOOK", regex: /boltbook/gi },
  { name: "BANNED_KEYWORD_FARMING_THE_FARM", regex: /farming-the-farm/gi },
  { name: "BANNED_KEYWORD_ORBITAL_FOUNDRY", regex: /orbital-foundry/gi },
  { name: "BANNED_KEYWORD_WEWOLK", regex: /wewolk/gi },
  { name: "BANNED_KEYWORD_9ROUTER", regex: /9router/gi },
  { name: "BANNED_KEYWORD_JOB_HUNTER", regex: /job-hunter/gi },
  { name: "BANNED_KEYWORD_POLYMARKET", regex: /polymarket/gi },
  { name: "BANNED_KEYWORD_URKO", regex: /(?<![A-Za-z0-9])urko(?![A-Za-z0-9])/gi },
];

function collectMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function unquote(raw) {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function redactMatch(value) {
  if (value.length <= 8) return `${value.slice(0, 2)}***`;
  return `${value.slice(0, 4)}***${value.slice(-2)}`;
}

function validateFrontmatter(relPath, lines, seenIds, findings) {
  if (lines[0] !== "---") {
    findings.push({
      file: relPath,
      line: 1,
      rule: "FRONTMATTER_MISSING",
      detail: "File must start with YAML frontmatter delimiter '---' on line 1.",
    });
    return null;
  }

  let endIdx = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === "---") {
      endIdx = i;
      break;
    }
  }

  if (endIdx === -1) {
    findings.push({
      file: relPath,
      line: 1,
      rule: "FRONTMATTER_UNCLOSED",
      detail: "YAML frontmatter is missing closing '---' delimiter.",
    });
    return null;
  }

  const meta = {};
  for (let i = 1; i < endIdx; i += 1) {
    const line = lines[i].trim();
    if (!line || line.startsWith("#")) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx <= 0) {
      findings.push({
        file: relPath,
        line: i + 1,
        rule: "FRONTMATTER_SYNTAX",
        detail: `Invalid frontmatter line: ${line}`,
      });
      continue;
    }
    const key = line.slice(0, colonIdx).trim();
    const rawVal = line.slice(colonIdx + 1).trim();
    meta[key] = { raw: rawVal, value: unquote(rawVal), line: i + 1 };
  }

  for (const key of REQUIRED_FRONTMATTER_KEYS) {
    if (!meta[key] || !meta[key].raw) {
      findings.push({
        file: relPath,
        line: 1,
        rule: "FRONTMATTER_REQUIRED_KEY",
        detail: `Missing required frontmatter key '${key}'.`,
      });
    }
  }

  if (meta.visibility && meta.visibility.value !== "public") {
    findings.push({
      file: relPath,
      line: meta.visibility.line,
      rule: "FRONTMATTER_VISIBILITY",
      detail: `visibility must be "public" (got "${meta.visibility.value}").`,
    });
  }

  if (meta.category && !ALLOWED_CATEGORIES.has(meta.category.value)) {
    findings.push({
      file: relPath,
      line: meta.category.line,
      rule: "FRONTMATTER_CATEGORY",
      detail: `Invalid category "${meta.category.value}".`,
    });
  }

  if (meta.tags) {
    try {
      const parsed = JSON.parse(meta.tags.raw);
      if (
        !Array.isArray(parsed) ||
        parsed.length === 0 ||
        !parsed.every((t) => typeof t === "string" && t.trim().length > 0)
      ) {
        findings.push({
          file: relPath,
          line: meta.tags.line,
          rule: "FRONTMATTER_TAGS",
          detail: "tags must be a non-empty JSON string array.",
        });
      }
    } catch {
      findings.push({
        file: relPath,
        line: meta.tags.line,
        rule: "FRONTMATTER_TAGS",
        detail: "tags must be valid JSON array syntax.",
      });
    }
  }

  if (meta.priority) {
    const p = Number(meta.priority.value);
    if (!Number.isFinite(p) || p <= 0) {
      findings.push({
        file: relPath,
        line: meta.priority.line,
        rule: "FRONTMATTER_PRIORITY",
        detail: `priority must be a positive number (got "${meta.priority.raw}").`,
      });
    }
  }

  if (meta.source_url && !meta.source_url.value.startsWith("https://")) {
    findings.push({
      file: relPath,
      line: meta.source_url.line,
      rule: "FRONTMATTER_SOURCE_URL",
      detail: `source_url must start with https:// (got "${meta.source_url.value}").`,
    });
  }

  if (meta.id && meta.id.value) {
    if (seenIds.has(meta.id.value)) {
      findings.push({
        file: relPath,
        line: meta.id.line,
        rule: "FRONTMATTER_DUPLICATE_ID",
        detail: `Duplicate frontmatter id "${meta.id.value}" (already used in ${seenIds.get(meta.id.value)}).`,
      });
    } else {
      seenIds.set(meta.id.value, relPath);
    }
  }

  return meta.id ? meta.id.value : null;
}

function main() {
  const files = collectMarkdownFiles(KNOWLEDGE_DIR);
  if (files.length === 0) {
    console.error(`[AUDIT FAIL] No markdown files found under ${KNOWLEDGE_DIR}`);
    process.exit(1);
  }

  const findings = [];
  const seenIds = new Map();
  let totalBytes = 0;
  let totalWords = 0;

  for (const absPath of files) {
    const relPath = path.relative(REPO_ROOT, absPath);
    const raw = fs.readFileSync(absPath, "utf8");
    totalBytes += Buffer.byteLength(raw, "utf8");
    totalWords += raw.trim().split(/\s+/).filter(Boolean).length;

    const lines = raw.replace(/\r\n/g, "\n").split("\n");
    validateFrontmatter(relPath, lines, seenIds, findings);

    for (let idx = 0; idx < lines.length; idx += 1) {
      const lineText = lines[idx];
      for (const rule of CONTENT_RULES) {
        rule.regex.lastIndex = 0;
        let match;
        while ((match = rule.regex.exec(lineText)) !== null) {
          findings.push({
            file: relPath,
            line: idx + 1,
            rule: rule.name,
            detail: `Matched ${redactMatch(match[0])}`,
          });
        }
      }
    }
  }

  if (findings.length > 0) {
    console.error(
      `[AUDIT FAIL] ${findings.length} violation(s) detected across ${files.length} file(s):`
    );
    for (const f of findings) {
      console.error(`  - ${f.file}:${f.line} [${f.rule}] ${f.detail}`);
    }
    process.exit(1);
  }

  console.log(
    `[AUDIT PASS] 0 violations across ${files.length} files (${totalWords} words, ${totalBytes} bytes).`
  );
  console.log(
    `[AUDIT IDS] ${Array.from(seenIds.entries())
      .map(([id, file]) => `${id} (${file})`)
      .join(", ")}`
  );
  process.exit(0);
}

main();
