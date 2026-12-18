export interface HarnessPreset {
  readonly cmd: string;
  readonly shortDesc: string;
  readonly prompt: string;
}

export interface BootStepDef {
  readonly id: string;
  readonly timestamp: string;
  readonly module: string;
  readonly pendingText: string;
  readonly doneText: string;
  readonly durationMs: number;
}

export interface IndexedDocMeta {
  readonly file: string;
  readonly size: string;
  readonly group: "profile" | "systems" | "engineering";
  readonly slug: string;
  readonly queryPrompt: string;
}

export const FORGE_ASCII_LOGO: readonly { text: string; color: string }[] = [
  {
    text: "███████╗ ██████╗ ██████╗  ██████╗ ███████╗     █████╗  ██████╗ ███████╗███╗   ██╗████████╗",
    color: "#facc15",
  },
  {
    text: "██╔════╝██╔═══██╗██╔══██╗██╔════╝ ██╔════╝    ██╔══██╗██╔════╝ ██╔════╝████╗  ██║╚══██╔══╝",
    color: "#fbbf24",
  },
  {
    text: "█████╗  ██║   ██║██████╔╝██║  ███╗█████╗      ███████║██║  ███╗█████╗  ██╔██╗ ██║   ██║   ",
    color: "#fb923c",
  },
  {
    text: "██╔══╝  ██║   ██║██╔══██╗██║   ██║██╔══╝      ██╔══██║██║   ██║██╔══╝  ██║╚██╗██║   ██║   ",
    color: "#ea580c",
  },
  {
    text: "██║     ╚██████╔╝██║  ██║╚██████╔╝███████╗    ██║  ██║╚██████╔╝███████╗██║ ╚████║   ██║   ",
    color: "#c2410c",
  },
  {
    text: "╚═╝      ╚═════╝ ╚═╝  ╚═╝ ╚═════╝ ╚══════╝    ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═══╝   ╚═╝   ",
    color: "#9a3412",
  },
];

export const FORGE_COMPACT_LOGO: readonly { text: string; color: string }[] = [
  { text: "█▀▀ █▀█ █▀█ █▀▀ █▀▀   ▄▀█ █▀▀ █▀▀ █▄░█ ▀█▀", color: "#facc15" },
  { text: "█▀░ █▄█ █▀▄ █▄█ ██▄   █▀█ █▄█ ██▄ █░▀█ ░█░", color: "#ea580c" },
];

export const FORGE_KATANA_CREST: readonly { text: string; color: string }[] = [
  { text: "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡴⢦⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀", color: "#facc15" },
  { text: "⠀⣤⣀⠀⠀⠀⠀⠀⠀⠞⠁⢰⡆⠈⠳⠄⠀⠀⠀⠀⠀⣀⣄⡀", color: "#facc15" },
  { text: "⠀⠹⣿⡿⣷⣦⣄⡀⠀⠀⠀⣾⣷⠀⠀⠀⢀⣠⣴⣾⢿⣿⠏⠀", color: "#fbbf24" },
  { text: "⠀⠀⠺⣿⣶⣭⣛⡿⢷⣦⡄⣿⣿⣀⣴⡾⢿⣛⣭⣶⣿⠇⠀⠀", color: "#fb923c" },
  { text: "⠀⠀⠀⠈⣻⣿⣟⠿⣷⣮⡅⣿⣿⣀⣵⣾⠿⣛⣿⡟⠁⠀⠀⠀", color: "#fb923c" },
  { text: "⠀⠀⠀⠀⠈⠻⣿⡿⣷⣮⡅⣿⣿⣀⣵⣾⢿⣿⠟⠁⠀⠀⠀⠀", color: "#ea580c" },
  { text: "⠀⠀⠀⠀⠀⠀⣿⣿⣦⡈⠁⣿⣿⠀⣁⣤⣿⡯⠄⠀⠀⠀⠀⠀", color: "#ea580c" },
  { text: "⠀⠀⠀⠀⠀⠀⠀⢉⣙⣋⣁⣿⣿⣀⣛⣋⠉⠀⠀⠀⠀⠀⠀⠀", color: "#d97706" },
  { text: "⠀⠀⠀⠀⠀⠀⠀⠘⠛⠛⢻⣿⣿⠛⠛⠛⠀⠀⠀⠀⠀⠀⠀⠀", color: "#c2410c" },
  { text: "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⡷⢾⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀", color: "#c2410c" },
  { text: "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸⣟⣻⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀", color: "#9a3412" },
  { text: "⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠛⠛⠛⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀", color: "#9a3412" },
];

export const HARNESS_BOOT_COMMAND =
  "forge-agent --profile naufal --engine rust-wasm --mode hybrid";

export const HARNESS_BOOT_STEPS: readonly BootStepDef[] = [
  {
    id: "wasm",
    timestamp: "0.04s",
    module: "wasm32::load",
    pendingText: "compiling src/lib/rag/rag_core.wasm (167.8 KB, C-ABI)...",
    doneText: "src/lib/rag/rag_core.wasm (167.8 KB) · ready in 15.2ms",
    durationMs: 250,
  },
  {
    id: "index",
    timestamp: "0.19s",
    module: "index::mount",
    pendingText: "hydrating knowledge.bin (140.4 KB · 22x768d int8 + BM25)...",
    doneText: "knowledge.bin mounted · 22 chunks · 2,217 vocab · RRF k=60",
    durationMs: 260,
  },
  {
    id: "corpus",
    timestamp: "0.35s",
    module: "corpus::verify",
    pendingText: "verifying 8 curated public docs & privacy exclusion list...",
    doneText: "8 public docs verified · 0 private repos · 0 secret hits",
    durationMs: 230,
  },
  {
    id: "guard",
    timestamp: "0.52s",
    module: "guard::arm",
    pendingText: "binding device-fp hash + HMAC cookie + 5-layer firewall...",
    doneText: "5-layer firewall armed · zero-WebGL identity · anti-injection on",
    durationMs: 240,
  },
  {
    id: "model",
    timestamp: "0.71s",
    module: "llm::attach",
    pendingText: "attaching gemini-3.5-flash-lite SSE + extractive fallback...",
    doneText: "gemini-3.5-flash-lite online · deterministic fallback armed",
    durationMs: 260,
  },
];

export const HARNESS_TOOLS: readonly {
  category: string;
  tools: readonly string[];
}[] = [
  {
    category: "rag",
    tools: ["wasm_hybrid_search", "bm25_fallback", "rrf_fusion"],
  },
  {
    category: "corpus",
    tools: ["read_cv", "inspect_londri", "inspect_ieee_grpc", "inspect_qris"],
  },
  {
    category: "guard",
    tools: ["prompt_firewall", "device_fp_guard", "stream_sanitizer"],
  },
];

export const INDEXED_DOCS: readonly IndexedDocMeta[] = [
  {
    file: "01-profile-and-cv.md",
    size: "6.6K",
    group: "profile",
    slug: "01-profile-and-cv",
    queryPrompt:
      "Give me a 30-second recruiter summary of Naufal Ananta: education, IEEE publication, flagship backend systems, and role availability.",
  },
  {
    file: "02-experience-ardata.md",
    size: "3.5K",
    group: "profile",
    slug: "02-experience-ardata",
    queryPrompt:
      "Summarize Naufal Ananta's Web Developer Intern experience at PT Ardata Digital Asia and his contributions to Eduline.",
  },
  {
    file: "03-project-londri-pos.md",
    size: "8.3K",
    group: "systems",
    slug: "03-project-londri-pos",
    queryPrompt:
      "Explain the 3-app Londri POS architecture, Prisma cash vs accrual ledger accounting, and staff mobile app.",
  },
  {
    file: "04-project-grpc-benchmark.md",
    size: "6.7K",
    group: "systems",
    slug: "04-project-grpc-benchmark",
    queryPrompt:
      "Explain Naufal's IEEE Xplore #11804203 REST vs gRPC benchmark methodology, NestJS setup, +45.9% RPS gain, and 100 KB tipping point.",
  },
  {
    file: "05-project-qris-emvco.md",
    size: "6.3K",
    group: "systems",
    slug: "05-project-qris-emvco",
    queryPrompt:
      "Explain how Naufal's Dynamic QRIS EMVCo gateway injects TLV tags and computes CRC16-CCITT without storing funds.",
  },
  {
    file: "06-projects-additional.md",
    size: "7.9K",
    group: "engineering",
    slug: "06-projects-additional",
    queryPrompt:
      "Summarize Naufal's additional software engineering systems including Hanggar inventory tracking, coding-the-game, and this portfolio's Rust/WASM RAG engine.",
  },
  {
    file: "07-skills-and-engineering-philosophy.md",
    size: "5.3K",
    group: "engineering",
    slug: "07-skills-and-engineering-philosophy",
    queryPrompt:
      "What is Naufal Ananta's core backend/full-stack tech stack, engineering principles, and system design philosophy?",
  },
  {
    file: "08-recruiter-faq.md",
    size: "6.0K",
    group: "profile",
    slug: "08-recruiter-faq",
    queryPrompt:
      "What roles, work modes (remote/hybrid/relocation), availability, and contact channels does Naufal Ananta prefer?",
  },
];

export const HARNESS_PRESETS: readonly HarnessPreset[] = [
  {
    cmd: "/summary",
    shortDesc: "30-sec recruiter brief & credentials",
    prompt:
      "Give me a 30-second recruiter summary of Naufal Ananta: education, IEEE publication, flagship backend systems, and availability.",
  },
  {
    cmd: "/grpc",
    shortDesc: "IEEE #11804203 REST vs gRPC benchmark",
    prompt:
      "Explain Naufal's IEEE Xplore #11804203 REST vs gRPC benchmark methodology, NestJS setup, +45.9% RPS gain, and 100 KB tipping point.",
  },
  {
    cmd: "/londri",
    shortDesc: "3-app Londri POS & cash/accrual ledger",
    prompt:
      "Explain the 3-app Londri POS architecture, Prisma cash vs accrual ledger accounting, and staff mobile app.",
  },
  {
    cmd: "/qris",
    shortDesc: "Dynamic QRIS EMVCo TLV + CRC16-CCITT",
    prompt:
      "Explain how Naufal's Dynamic QRIS EMVCo gateway injects TLV tags and computes CRC16-CCITT without storing funds.",
  },
  {
    cmd: "/stack",
    shortDesc: "Core stack, availability & relocation",
    prompt:
      "What is Naufal Ananta's core backend/full-stack stack, availability for full-time/contract roles, and relocation/remote preference?",
  },
];

export const BUILTIN_COMMANDS = [
  "/summary",
  "/grpc",
  "/londri",
  "/qris",
  "/stack",
  "/status",
  "/reboot",
  "/help",
  "/clear",
  "ls",
  "cat",
  "whoami",
  "neofetch",
  "status",
  "reboot",
  "help",
  "clear",
  "exit",
] as const;

export const BRAILLE_SPINNER = [
  "⠋",
  "⠙",
  "⠹",
  "⠸",
  "⠼",
  "⠴",
  "⠦",
  "⠧",
  "⠇",
  "⠏",
] as const;

export function buildLsOutput(): string {
  const rows = INDEXED_DOCS.map(
    (doc) => `-r--r--r--  1 naufal  public  ${doc.size.padStart(4, " ")}  ${doc.file}`
  );
  return [
    "total 8 verified public docs (0 private repos · 0 secrets)",
    ...rows,
    "",
    "tip: run `cat 04` or `cat 03-project-londri-pos.md` to inspect via RAG.",
  ].join("\n");
}

export function buildWhoamiOutput(): string {
  return [
    "Naufal Ananta — Backend & Full-Stack Systems Engineer",
    "  degree   : S1 Rekayasa Perangkat Lunak, Telkom University Purwokerto (GPA 3.52 / 4.00, Thesis A)",
    "  intern   : Web Developer Intern — PT Ardata Digital Asia (Eduline)",
    "  paper    : First Author, IEEE Xplore #11804203 (10th ICITISEE 2026)",
    "  stack    : TypeScript · NestJS · Next.js · Vue · PostgreSQL · Prisma · gRPC · Docker · Rust/WASM",
    "  location : Purwokerto, Central Java, ID · Remote / Hybrid / Relocation",
    "  web      : https://www.naufalananta.software",
  ].join("\n");
}

export function buildHelpOutput(): string {
  return [
    "FORGE AGENT HARNESS — COMMAND REFERENCE",
    "",
    "  AGENT QUERIES (Rust/WASM Hybrid RAG + Gemini SSE)",
    "  /summary        30-second recruiter summary & credentials",
    "  /grpc           IEEE #11804203 REST vs gRPC benchmark analysis",
    "  /londri         3-app Londri POS & Prisma cash/accrual ledger",
    "  /qris           EMVCo Dynamic QRIS TLV injection & CRC16-CCITT",
    "  /stack          Core tech stack, availability & relocation",
    "  cat <num|file>  Inspect a specific indexed doc (e.g. `cat 04`)",
    "  <free text>     Ask any portfolio question in English or Bahasa Indonesia",
    "",
    "  LOCAL HARNESS BUILTINS (0 API tokens)",
    "  ls              List all 8 curated public documents in knowledge.bin",
    "  whoami          Print Naufal Ananta's engineering identity summary",
    "  neofetch        Render Twilight Forge system & stack fetch card",
    "  status          Show live WASM engine, index, session & firewall telemetry",
    "  reboot          Replay full cold-boot runtime initialization sequence",
    "  clear / Ctrl+L  Clear terminal scrollback",
    "  Ctrl+C          Abort active token stream",
    "  exit / Esc      Close Forge Agent harness",
  ].join("\n");
}

export function buildNeofetchOutput(sessionId: string): string {
  return [
    "     ⢀⡴⢦⡀        naufal@forge-agent",
    "   ⠞⠁⢰⡆⠈⠳⠄      ──────────────────────────────────────────",
    "  ⠹⣿⣷⣄⣾⣷⣠⣾⣿⠏    Runtime : Rust wasm32-unknown-unknown (167.8 KB)",
    "   ⠺⣿⣛⡿⣿⣿⢿⣛⣿⠇   Index   : knowledge.bin (140.4 KB · 22x768d Int8)",
    "    ⠈⣻⣿⠿⣿⣿⠿⣿⡟⠁   Model   : gemini-3.5-flash-lite + BM25 fallback",
    "      ⣿⣿⠀⣿⣿⠀⣿⡯    Corpus  : 8 public docs · 0 private repos",
    "       ⢉⣋⣿⣿⣋⠉     Stack   : NestJS · Next.js · PostgreSQL · gRPC",
    "       ⠘⠛⣿⣿⠛⠃     Paper   : IEEE Xplore #11804203 (+45.9% RPS)",
    "          ⢸⡷⢾        Session : " + sessionId,
    "          ⠛⠛⠛        Theme   : Twilight Forge (#050506 / #ea580c / #facc15)",
  ].join("\n");
}
