export type Project = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tech: string[];
  metrics: { label: string; value: string }[];
  repo: string;
  demo?: string;
  accent: string; // gradient stops
  year: string;
};

export const projects: Project[] = [
  {
    id: "londri-pos",
    title: "Londri Management System",
    subtitle: "3-App POS, Android Staff App & Accrual Accounting",
    description:
      "Production 3-app laundry ecosystem: Express 5 + Prisma + Neon PostgreSQL REST API (JWT/bcrypt RBAC, OpenAPI), Next.js Superadmin financial analytics separating cash vs. accrual net settlement with 31-day daily closing charts, and an Ionic Vue + Capacitor Android staff app.",
    tech: ["Express 5", "Next.js", "Ionic Vue", "PostgreSQL", "Prisma", "TailwindCSS"],
    metrics: [
      { label: "Architecture", value: "3-App Suite" },
      { label: "Reconciliation", value: "Cash/Accrual" },
      { label: "Closing Window", value: "31-Day" },
    ],
    repo: "https://github.com/NaufalAnantaSE/londri-fe-admn",
    demo: "https://londri-fe-admn.vercel.app",
    accent: "from-pink-500 via-rose-500 to-orange-400",
    year: "2026",
  },
  {
    id: "big-short-agentic",
    title: "Big Short Agentic",
    subtitle: "Multi-Tenant Market Scanner & Encrypted Execution Engine",
    description:
      "Multi-tenant automated market analysis and futures execution platform engineered in Python FastAPI with isolated worker orchestration, a mobile-first Vue 3 webview, strict Admin vs. Trader RBAC, Fernet AES encrypted credential storage, and multi-agent LLM risk evaluation.",
    tech: ["Python", "FastAPI", "Vue 3", "SQLite", "Fernet AES", "LLM Agents", "TailwindCSS"],
    metrics: [
      { label: "GitHub Stars", value: "33★" },
      { label: "Key Vault", value: "Fernet AES" },
      { label: "Isolation", value: "Multi-Tenant" },
    ],
    repo: "https://github.com/NaufalAnantaSE/big-short-agentic",
    accent: "from-amber-500 via-orange-500 to-rose-500",
    year: "2026",
  },
  {
    id: "rest-vs-grpc",
    title: "REST vs gRPC Benchmark",
    subtitle: "AWS EC2 Microservice Load-Testing & HTTP/2 HoL Study",
    description:
      "Empirical NestJS microservice benchmark executing 144 automated K6 load-testing iterations across 1 KB–1 MB payloads and 50–200 VUs on AWS EC2 with Prometheus & Grafana. Proved up to 45.9% higher gRPC throughput while uncovering a 100 KB HTTP/2 TCP Head-of-Line Blocking tipping point (Accepted for external publication, 2026).",
    tech: ["NestJS", "gRPC", "Protobuf", "AWS EC2", "Prometheus", "Grafana", "K6", "Docker"],
    metrics: [
      { label: "Throughput gain", value: "+45.9%" },
      { label: "HoL Tipping Pt", value: "100 KB" },
      { label: "K6 Iterations", value: "144" },
    ],
    repo: "https://github.com/NaufalAnantaSE/performance-comparative-analysis",
    accent: "from-violet-600 via-purple-500 to-blue-500",
    year: "2026",
  },
  {
    id: "danabiz-qris",
    title: "Dynamic QRIS EMVCo Gateway",
    subtitle: "Static-to-Dynamic Merchant Payment Generator",
    description:
      "Stateless EMVCo TLV payment generator parsing static merchant QRIS strings (DANA Bisnis), injecting Tag 54 transaction amounts, switching POI 11→12, recalculating CRC16-CCITT checksums in real time, and serving OpenAPI 3.0 PNG streams alongside a Vue 3 cashier dashboard.",
    tech: ["Express.js", "Vue 3", "Vite", "EMVCo TLV", "OpenAPI 3.0", "Docker"],
    metrics: [
      { label: "Checksum logic", value: "CRC16" },
      { label: "Spec standard", value: "EMVCo" },
      { label: "Output format", value: "PNG & Web" },
    ],
    repo: "https://github.com/NaufalAnantaSE/dynamic-qirs-generator",
    accent: "from-emerald-500 via-teal-500 to-cyan-500",
    year: "2026",
  },
  {
    id: "hanggar",
    title: "Hanggar Management System",
    subtitle: "Aircraft Operations & Movement Tracking",
    description:
      "Operational dashboard for aircraft hangar logistics — movement tracking, real-time filtering, validated entry workflows, NextAuth RBAC, and automated Excel (.xlsx) & Google Sheets reporting backed by PostgreSQL and Prisma ORM.",
    tech: ["TypeScript", "Next.js", "PostgreSQL", "Prisma", "NextAuth", "ExcelJS"],
    metrics: [
      { label: "Reporting", value: "XLSX & GSheets" },
      { label: "Audit trail", value: "100%" },
      { label: "Stack", value: "App Router" },
    ],
    repo: "https://github.com/NaufalAnantaSE/Sistem-Pendataan-Keluar-Masuk-Hanggar",
    accent: "from-blue-600 via-indigo-500 to-violet-500",
    year: "2026",
  },
];

export type TechItem = {
  name: string;
  category: "Frontend" | "Backend" | "Database" | "Cloud" | "DevOps" | "AI";
  color: string;
};

export const techStack: TechItem[] = [
  { name: "Next.js", category: "Frontend", color: "#ffffff" },
  { name: "React", category: "Frontend", color: "#61dafb" },
  { name: "Vue 3", category: "Frontend", color: "#42b883" },
  { name: "TypeScript", category: "Frontend", color: "#3178c6" },
  { name: "TailwindCSS", category: "Frontend", color: "#38bdf8" },
  { name: "NestJS", category: "Backend", color: "#ea2845" },
  { name: "Express.js", category: "Backend", color: "#e5e7eb" },
  { name: "Node.js", category: "Backend", color: "#68a063" },
  { name: "Python", category: "Backend", color: "#ffd343" },
  { name: "FastAPI", category: "Backend", color: "#05998b" },
  { name: "gRPC", category: "Backend", color: "#5ac5c9" },
  { name: "Laravel", category: "Backend", color: "#ff2d20" },
  { name: "PostgreSQL", category: "Database", color: "#336791" },
  { name: "Prisma", category: "Database", color: "#5a67d8" },
  { name: "MySQL", category: "Database", color: "#00758f" },
  { name: "Redis", category: "Database", color: "#dc382d" },
  { name: "MongoDB", category: "Database", color: "#47a248" },
  { name: "AWS EC2", category: "Cloud", color: "#ff9900" },
  { name: "Linux", category: "Cloud", color: "#fcc624" },
  { name: "Vercel", category: "Cloud", color: "#ffffff" },
  { name: "Docker", category: "DevOps", color: "#2496ed" },
  { name: "Kubernetes", category: "DevOps", color: "#326ce5" },
  { name: "Prometheus", category: "DevOps", color: "#e6522c" },
  { name: "Grafana", category: "DevOps", color: "#f46800" },
  { name: "K6", category: "DevOps", color: "#7d64ff" },
  { name: "GitHub Actions", category: "DevOps", color: "#2088ff" },
  { name: "MCP Agents", category: "AI", color: "#a78bfa" },
  { name: "LLM APIs", category: "AI", color: "#74aa9c" },
  { name: "IBM Granite", category: "AI", color: "#0f62fe" },
];

export const categories = [
  "Frontend",
  "Backend",
  "Database",
  "Cloud",
  "DevOps",
  "AI",
] as const;

export const timeline = [
  {
    year: "2022",
    title: "Started Software Engineering",
    description:
      "Entered Telkom University Purwokerto — focused on algorithms, software architecture, and core computer science fundamentals.",
  },
  {
    year: "2023",
    title: "Backend & Full-Stack Foundations",
    description:
      "Specialized in TypeScript/Node.js (NestJS, Express), Python (FastAPI), relational database design, and RESTful service architecture.",
  },
  {
    year: "2024",
    title: "Distributed Systems & Cloud Tooling",
    description:
      "Deepened expertise in Docker containerization, gRPC/Protobuf microservices, and observability pipelines with Prometheus & Grafana.",
  },
  {
    year: "2025",
    title: "Web Developer Intern at PT Ardata Digital Asia",
    description:
      "Engineered backend and full-stack modules for the Eduline educational platform (Jul–Oct 2025), eliminating critical mobile force-close payload bugs and optimizing SQL queries.",
  },
  {
    year: "2026",
    title: "B.Eng. in Software Engineering (S.Kom.) & Production Systems",
    description:
      "Graduated from Telkom University (GPA 3.52/4.00, Thesis Grade A & accepted for external publication). Shipped Londri 3-App POS Ecosystem, Big Short Agentic (33★), and EMVCo Dynamic QRIS Gateway.",
  },
];

export const socials = {
  email: "mailto:anantanaufal250@gmail.com",
  github: "https://github.com/NaufalAnantaSE",
  linkedin: "https://www.linkedin.com/in/naufal-ananta04/",
  instagram: "https://www.instagram.com/naufal_ananta_",
  cv: "/CV_Naufal_Ananta.pdf",
};
