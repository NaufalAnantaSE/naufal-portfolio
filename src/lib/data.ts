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
    subtitle: "3-App POS, Android Staff App & Accrual Accounting",
    description:
      "Production 3-application laundry ecosystem: Express 5 + Prisma + Neon PostgreSQL REST API (JWT/bcrypt RBAC, OpenAPI), Next.js Superadmin financial analytics separating cash vs. accrual net settlement with 31-day daily closing charts, and an Ionic Vue + Capacitor Android staff app.",
    tech: ["Express 5", "Next.js", "Ionic Vue", "PostgreSQL", "Prisma", "Tailwind CSS"],
    metrics: [
      { label: "Architecture", value: "3-App Suite" },
      { label: "Reconciliation", value: "Cash / Accrual" },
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
    subtitle: "IEEE Xplore Published AWS EC2 Load-Testing Study",
    description:
      "Published at the 10th ICITISEE 2026 (IEEE Xplore #11804203). Empirical NestJS microservice benchmark executing 144 automated K6 load-testing iterations across 1 KB–1 MB payloads and 50–200 VUs on AWS EC2 with Prometheus & Grafana. Proved up to 45.9% higher gRPC throughput while uncovering a 100 KB HTTP/2 TCP Head-of-Line Blocking tipping point.",
    tech: ["NestJS", "gRPC", "Protobuf", "AWS EC2", "Prometheus", "Grafana", "K6", "Docker"],
    metrics: [
      { label: "Throughput Gain", value: "+45.9%" },
      { label: "HoL Tipping Pt", value: "100 KB" },
      { label: "K6 Iterations", value: "144 Runs" },
    ],
    repo: "https://github.com/NaufalAnantaSE/performance-comparative-analysis",
    demo: "https://ieeexplore.ieee.org/abstract/document/11804203",
    demoLabel: "IEEE Xplore Paper",
    year: "2026",
  },
  {
    id: "danabiz-qris",
    title: "Dynamic QRIS EMVCo Gateway",
    subtitle: "Stateless Static-to-Dynamic Merchant Payment Generator",
    description:
      "Stateless EMVCo TLV payment generator parsing static merchant QRIS strings (DANA Bisnis), injecting Tag 54 transaction amounts, switching Point-of-Initiation 11→12, recalculating CRC16-CCITT checksums in real time, and serving OpenAPI 3.0 PNG streams alongside a Vue 3 cashier dashboard.",
    tech: ["Express.js", "Vue 3", "Vite", "EMVCo TLV", "OpenAPI 3.0", "Docker"],
    metrics: [
      { label: "Checksum Spec", value: "CRC16-CCITT" },
      { label: "Standard", value: "EMVCo TLV" },
      { label: "Delivery", value: "PNG + Web" },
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
  { name: "NestJS", category: "Backend", color: "#ea2845", usage: "Modular REST & gRPC microservices" },
  { name: "Express.js", category: "Backend", color: "#e2e8f0", usage: "Londri POS API & EMVCo QRIS gateway" },
  { name: "Node.js", category: "Backend", color: "#68a063", usage: "Event-driven TypeScript/JS services" },
  { name: "Python (FastAPI)", category: "Backend", color: "#38bdf8", usage: "Async REST services & automation" },
  { name: "gRPC & Protobuf", category: "Backend", color: "#5ac5c9", usage: "HTTP/2 binary inter-service RPC" },
  { name: "Laravel (PHP)", category: "Backend", color: "#ff2d20", usage: "Monolithic web & REST backends" },
  { name: "TypeScript", category: "Frontend", color: "#3178c6", usage: "End-to-end strict type contracts" },
  { name: "Next.js", category: "Frontend", color: "#f8fafc", usage: "App Router dashboards & SSR" },
  { name: "React", category: "Frontend", color: "#61dafb", usage: "Stateful client UI architecture" },
  { name: "Vue 3 & Vite", category: "Frontend", color: "#42b883", usage: "Cashier webviews & merchant portals" },
  { name: "Ionic Capacitor", category: "Frontend", color: "#4f8ef7", usage: "Android staff operational APK" },
  { name: "Tailwind CSS", category: "Frontend", color: "#38bdf8", usage: "Design-token responsive interfaces" },
  { name: "PostgreSQL", category: "Database", color: "#336791", usage: "Neon cloud relational & indexing" },
  { name: "Prisma ORM", category: "Database", color: "#818cf8", usage: "Type-safe schema & migrations" },
  { name: "MySQL & SQLite", category: "Database", color: "#00758f", usage: "Transactional & embedded storage" },
  { name: "Redis", category: "Database", color: "#dc382d", usage: "Low-latency caching & rate limits" },
  { name: "MongoDB", category: "Database", color: "#47a248", usage: "Document data modeling" },
  { name: "Docker & Compose", category: "DevOps & Cloud", color: "#2496ed", usage: "Reproducible service containers" },
  { name: "AWS EC2", category: "DevOps & Cloud", color: "#f59e0b", usage: "Cloud compute & benchmark hosts" },
  { name: "Linux & Nginx", category: "DevOps & Cloud", color: "#eab308", usage: "Ubuntu server & reverse proxy" },
  { name: "K6 Load Testing", category: "DevOps & Cloud", color: "#7d64ff", usage: "144-run stress & VU telemetry" },
  { name: "Prometheus & Grafana", category: "DevOps & Cloud", color: "#f97316", usage: "Metrics scraping & p95 dashboards" },
  { name: "GitHub Actions", category: "DevOps & Cloud", color: "#3b82f6", usage: "Automated CI/CD build pipelines" },
  { name: "OpenAPI / Swagger", category: "AI & Tooling", color: "#84cc16", usage: "Machine-readable REST contracts" },
  { name: "MCP & LLM APIs", category: "AI & Tooling", color: "#60a5fa", usage: "Model Context Protocol & tool integrations" },
  { name: "Antigravity (AGY)", category: "AI & Tooling", color: "#f4f4f5", usage: "Multi-agent IDE, CLI & workflow orchestration" },
  { name: "Hermes Agent", category: "AI & Tooling", color: "#f4f4f5", usage: "Autonomous agent runtime, skills & cron ops" },
  { name: "OpenClaw", category: "AI & Tooling", color: "#f4f4f5", usage: "Agentic automation & tool-use workflows" },
  { name: "Claude Code", category: "AI & Tooling", color: "#f4f4f5", usage: "Agentic codebase refactoring & feature delivery" },
  { name: "OpenAI Codex CLI", category: "AI & Tooling", color: "#f4f4f5", usage: "Terminal-based coding & PR delegation" },
  { name: "9Router", category: "AI & Tooling", color: "#f4f4f5", usage: "OpenAI-compatible multi-provider LLM gateway" },
  { name: "IBM Granite", category: "AI & Tooling", color: "#2563eb", usage: "AI-assisted software engineering" },
];

export const categories = [
  "Backend",
  "Frontend",
  "Database",
  "DevOps & Cloud",
  "AI & Tooling",
] as const;

export const timeline = [
  {
    year: "2022",
    role: "Academic Foundation",
    title: "Entered Software Engineering — Telkom University",
    description:
      "Started B.Eng. in Software Engineering (S1 Rekayasa Perangkat Lunak) at Telkom University Purwokerto, focusing on data structures, algorithms, and software architecture.",
  },
  {
    year: "2023 – 2024",
    role: "Systems & Protocols",
    title: "Backend Architecture, Docker & Distributed RPC",
    description:
      "Specialized in TypeScript/Node.js (NestJS, Express), Python (FastAPI), relational schema optimization, and containerized microservice observability with Prometheus & Grafana.",
  },
  {
    year: "Jul – Oct 2025",
    role: "Industry Internship",
    title: "Web Developer Intern — PT Ardata Digital Asia",
    description:
      "Engineered backend and full-stack modules for the Eduline educational platform, diagnosed and eliminated a critical API payload bug causing mobile force-closes, and standardized validation pipelines.",
  },
  {
    year: "Jul – Nov 2026",
    role: "Graduation & IEEE Xplore",
    title: "B.Eng. (S.Kom.), 10th ICITISEE Presenter & Production Delivery",
    description:
      "Graduated with GPA 3.52/4.00 (Thesis Grade A). Presented first-author NestJS REST vs. gRPC research indexed in IEEE Xplore (#11804203), and shipped Londri 3-App POS Suite & EMVCo Dynamic QRIS Gateway.",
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
};
