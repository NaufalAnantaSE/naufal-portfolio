export type Project = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tech: string[];
  metrics: { label: string; value: string }[];
  repo: string;
  demo?: string;
  demoLabel?: string;
  year: string;
};

export const projects: Project[] = [
  {
    id: "londri-pos",
    title: "Londri Management System",
    subtitle: "3-App Transactional POS, Android APK & Accrual Ledger",
    description:
      "Three-application transactional POS platform: an Express 5, Prisma, and Neon PostgreSQL REST API enforcing JWT/bcrypt RBAC, OpenAPI contracts, and deposit isolation; a Next.js Superadmin console separating cash vs. accrual net settlement across 31-day daily closing windows; and an Ionic Vue + Capacitor Android staff app for counter intake and QRIS checkout.",
    tech: ["Express 5", "Next.js", "Ionic Vue", "PostgreSQL", "Prisma", "Tailwind CSS"],
    metrics: [
      { label: "Topology", value: "3-App Suite" },
      { label: "Ledger Model", value: "Cash / Accrual" },
      { label: "Closing Window", value: "31-Day" },
    ],
    repo: "https://github.com/NaufalAnantaSE/londri-fe-admn",
    demo: "https://londri-fe-admn.vercel.app",
    demoLabel: "Live Admin Demo",
    year: "2026",
  },
  {
    id: "rest-vs-grpc",
    title: "REST vs gRPC Microservice Benchmark",
    subtitle: "10th ICITISEE 2026 · IEEE Xplore #11804203",
    description:
      "First-author NestJS microservice benchmark published in IEEE Xplore (#11804203, 10th ICITISEE 2026). Executed 144 automated K6 load runs across 1 KB–1 MB payloads and 50–200 VUs on AWS EC2 with Prometheus and Grafana telemetry, measuring up to +45.9% higher peak gRPC RPS while isolating a 100 KB HTTP/2 TCP Head-of-Line Blocking tipping point.",
    tech: ["NestJS", "gRPC", "Protobuf", "AWS EC2", "Prometheus", "Grafana", "K6", "Docker"],
    metrics: [
      { label: "Peak gRPC RPS", value: "+45.9%" },
      { label: "HoL Tipping Pt", value: "100 KB" },
      { label: "K6 Load Runs", value: "144 Runs" },
    ],
    repo: "https://github.com/NaufalAnantaSE/performance-comparative-analysis",
    demo: "https://ieeexplore.ieee.org/abstract/document/11804203",
    demoLabel: "IEEE Xplore Paper",
    year: "2026",
  },
  {
    id: "danabiz-qris",
    title: "Dynamic QRIS EMVCo Gateway",
    subtitle: "Stateless EMVCo TLV Tag 54 & CRC16-CCITT Payment Generator",
    description:
      "Stateless EMVCo TLV gateway converting static merchant QRIS payloads (DANA Bisnis) into exact-amount dynamic QR codes: switches Tag 01 Point of Initiation (11 to 12), injects Tag 54 transaction amounts, recomputes Tag 63 CRC16-CCITT (Poly 0x1021) checksums in real time, and serves OpenAPI 3.0 PNG streams alongside a Vue 3 cashier dashboard.",
    tech: ["Express.js", "Vue 3", "Vite", "EMVCo TLV", "OpenAPI 3.0", "Docker"],
    metrics: [
      { label: "Checksum Spec", value: "CRC16-CCITT" },
      { label: "Wire Mutation", value: "Tag 01 / 54 / 63" },
      { label: "Runtime", value: "Stateless API" },
    ],
    repo: "https://github.com/NaufalAnantaSE/dynamic-qirs-generator",
    year: "2026",
  },
];

export type TechItem = {
  name: string;
  category: "Backend" | "Frontend" | "Database" | "DevOps & Cloud" | "AI & Tooling";
  color: string;
  usage: string;
};

export const techStack: TechItem[] = [
  { name: "NestJS", category: "Backend", color: "#ea2845", usage: "Modular DI backends, REST APIs & HTTP/2 gRPC services" },
  { name: "Express.js", category: "Backend", color: "#e2e8f0", usage: "Express 5 RBAC POS API & stateless EMVCo QRIS gateway" },
  { name: "Node.js", category: "Backend", color: "#68a063", usage: "Event-driven TypeScript APIs & streaming services" },
  { name: "Python (FastAPI)", category: "Backend", color: "#38bdf8", usage: "Async REST endpoints, data tooling & automation workers" },
  { name: "gRPC & Protobuf", category: "Backend", color: "#5ac5c9", usage: "HTTP/2 binary RPC contracts & inter-service transport" },
  { name: "Laravel (PHP)", category: "Backend", color: "#ff2d20", usage: "Monolithic web platforms & structured REST backends" },
  { name: "TypeScript", category: "Frontend", color: "#3178c6", usage: "Strict end-to-end API, schema & UI type contracts" },
  { name: "Next.js", category: "Frontend", color: "#f8fafc", usage: "App Router financial dashboards & server-rendered apps" },
  { name: "React", category: "Frontend", color: "#61dafb", usage: "Stateful operational consoles & data visualizations" },
  { name: "Vue 3 & Vite", category: "Frontend", color: "#42b883", usage: "Merchant cashier dashboards & fast SPA webviews" },
  { name: "Ionic Capacitor", category: "Frontend", color: "#4f8ef7", usage: "Cross-platform Android staff operational APKs" },
  { name: "Tailwind CSS", category: "Frontend", color: "#38bdf8", usage: "Token-driven responsive layouts & editorial systems" },
  { name: "PostgreSQL", category: "Database", color: "#336791", usage: "ACID transactional ledgers, indexing & Neon cloud DB" },
  { name: "Prisma ORM", category: "Database", color: "#818cf8", usage: "Type-safe relational schemas & versioned migrations" },
  { name: "MySQL & SQLite", category: "Database", color: "#00758f", usage: "Relational web backends & embedded local persistence" },
  { name: "Redis", category: "Database", color: "#dc382d", usage: "Low-latency caching, queues & request rate limiting" },
  { name: "MongoDB", category: "Database", color: "#47a248", usage: "Document storage & flexible schema aggregation" },
  { name: "Docker & Compose", category: "DevOps & Cloud", color: "#2496ed", usage: "Reproducible multi-service container topologies" },
  { name: "AWS EC2", category: "DevOps & Cloud", color: "#f59e0b", usage: "Isolated cloud compute & load-benchmark hosts" },
  { name: "Linux & Nginx", category: "DevOps & Cloud", color: "#eab308", usage: "Ubuntu server administration & reverse-proxy routing" },
  { name: "K6 Load Testing", category: "DevOps & Cloud", color: "#7d64ff", usage: "Automated 144-run VU throughput & latency benchmarks" },
  { name: "Prometheus & Grafana", category: "DevOps & Cloud", color: "#f97316", usage: "Time-series metric scraping & p95 observability" },
  { name: "GitHub Actions", category: "DevOps & Cloud", color: "#3b82f6", usage: "Automated build verification & CI/CD pipelines" },
  { name: "OpenAPI / Swagger", category: "AI & Tooling", color: "#84cc16", usage: "Machine-readable REST specs & client contract docs" },
  { name: "MCP & LLM APIs", category: "AI & Tooling", color: "#60a5fa", usage: "Model Context Protocol servers & structured tool calls" },
  { name: "Antigravity (AGY)", category: "AI & Tooling", color: "#f4f4f5", usage: "Multi-agent IDE, CLI & parallel workflow orchestration" },
  { name: "Hermes Agent", category: "AI & Tooling", color: "#f4f4f5", usage: "Autonomous agent runtime, custom skills & scheduled ops" },
  { name: "OpenClaw", category: "AI & Tooling", color: "#f4f4f5", usage: "Agentic automation & tool-execution workflows" },
  { name: "Claude Code", category: "AI & Tooling", color: "#f4f4f5", usage: "Terminal-driven codebase refactoring & feature delivery" },
  { name: "OpenAI Codex CLI", category: "AI & Tooling", color: "#f4f4f5", usage: "Scoped CLI code generation & PR verification" },
  { name: "9Router", category: "AI & Tooling", color: "#f4f4f5", usage: "OpenAI-compatible multi-provider model gateway" },
  { name: "IBM Granite", category: "AI & Tooling", color: "#2563eb", usage: "LLM-assisted code analysis & software engineering" },
];

export const categories = [
  "Backend",
  "Frontend",
  "Database",
  "DevOps & Cloud",
  "AI & Tooling",
] as const;

export type TimelineItem = {
  year: string;
  role: string;
  title: string;
  description: string;
};

export const timeline: TimelineItem[] = [
  {
    year: "2022",
    role: "Academic Foundation",
    title: "B.Eng. Software Engineering — Telkom University Purwokerto",
    description:
      "Enrolled in S1 Software Engineering (Rekayasa Perangkat Lunak) at Telkom University Purwokerto, focusing on data structures, algorithms, relational modeling, and software architecture.",
  },
  {
    year: "2023 – 2024",
    role: "Backend & Distributed Systems",
    title: "Backend Architecture, Containers & RPC Observability",
    description:
      "Focused on TypeScript/Node.js services (NestJS, Express), Python APIs (FastAPI), relational schema optimization, Dockerized service topologies, and Prometheus/Grafana observability.",
  },
  {
    year: "Jul – Oct 2025",
    role: "Industry Internship",
    title: "Web Developer Intern — PT Ardata Digital Asia",
    description:
      "Delivered backend and full-stack modules for the Eduline educational platform, traced and resolved a critical API payload serialization defect causing mobile force-closes, and standardized request validation pipelines.",
  },
  {
    year: "Jul – Nov 2026",
    role: "Graduation & IEEE Publication",
    title: "S.Kom. Graduation, 10th ICITISEE Presenter & Production Delivery",
    description:
      "Graduated with GPA 3.52/4.00 (Thesis Grade A). Presented first-author NestJS REST vs. gRPC research indexed in IEEE Xplore (#11804203), and shipped the Londri 3-App POS Suite and stateless EMVCo Dynamic QRIS Gateway.",
  },
];

export const socials = {
  email: "mailto:anantanaufal250@gmail.com",
  github: "https://github.com/NaufalAnantaSE",
  linkedin: "https://www.linkedin.com/in/naufal-ananta04/",
  instagram: "https://www.instagram.com/naufal_ananta_",
  ieee: "https://ieeexplore.ieee.org/abstract/document/11804203",
  cv: "/CV_Naufal_Ananta.pdf",
  cvId: "/CV_Naufal_Ananta_ID.pdf",
} as const;
