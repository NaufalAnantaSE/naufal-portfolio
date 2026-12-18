import { socials } from "./data";

export type HeroProofItem = {
  label: string;
  value: string;
};

export type HeroScrubberChapter = {
  idx: number;
  label: string;
  title: string;
  frac: number;
};

export const heroCopy = {
  sectionAriaLabel: "Engineering introduction and interactive Katana scroll sequence",
  act0: {
    eyebrow: "Backend & Full-Stack Systems Engineer · Purwokerto, ID",
    headline: "Naufal Ananta",
    subcopy:
      "TypeScript, NestJS, PostgreSQL, and gRPC engineer — IEEE Xplore published (#11804203), shipping multi-app transactional POS systems and stateless EMVCo payment gateways.",
    proof: [
      { label: "Core Stack", value: "NestJS · TS · Postgres · gRPC" },
      { label: "Publication", value: "IEEE Xplore #11804203 (+45.9% RPS)" },
      { label: "Credentials", value: "S.Kom. · GPA 3.52 · Thesis A" },
    ] as readonly HeroProofItem[],
    primaryCta: "Selected Work",
    secondaryCta: "Resume PDF",
  },
  act1: {
    eyebrow: "01 / SYSTEMS DISCIPLINE",
    headline: "Typed contracts, ACID ledgers",
    body: "Strict OpenAPI and Protobuf boundaries, cash-vs-accrual relational schemas, and containerized services engineered for predictable behavior under load.",
  },
  act2: {
    eyebrow: "02 / MEASURED EXECUTION",
    headline: "Benchmarked before production",
    body: "144 automated K6 load runs on AWS EC2, 3-app POS delivery with 31-day ledger closing, and real-time CRC16-CCITT payment wire generation.",
    cta: "Inspect Selected Work",
  },
  scrubber: {
    sequencePrefix: "KATANA.SEQ",
    totalFrames: 120,
    chapterGroupAriaLabel: "Jump to sequence chapter",
    chapters: [
      { idx: 0, label: "00", title: "Positioning", frac: 0.0 },
      { idx: 1, label: "01", title: "Systems Discipline", frac: 0.52 },
      { idx: 2, label: "02", title: "Measured Execution", frac: 0.82 },
    ] as readonly HeroScrubberChapter[],
    skipAtStart: "Scroll or Skip",
    skipActive: "Skip to Work",
  },
} as const;

export type WireSpecFrame = {
  tag: string;
  len: string;
  val: string;
  desc: string;
};

export const projectsCopy = {
  heading: "Selected Work",
  countLabel: "03 Shipped Systems · 2026",
  featured: {
    eyebrowPrefix: "01 · PRODUCTION SUITE",
    demoFallbackLabel: "Live Demo",
    repoLabel: "Repository",
    diagram: {
      figureIndex: "FIG 01 · SYSTEM ARCHITECTURE",
      figureTag: "3-APP ECOSYSTEM",
      ariaLabel:
        "Londri 3-application system architecture connecting Next.js Superadmin and Ionic Vue Capacitor Android clients through Express 5 Prisma API to Neon PostgreSQL",
      nodes: {
        webClient: {
          tag: "CLIENT 01 · WEB",
          title: "Next.js Superadmin",
          meta: "Cash vs Accrual · 31d",
        },
        androidClient: {
          tag: "CLIENT 02 · ANDROID",
          title: "Ionic Vue Capacitor",
          meta: "POS Intake · QRIS",
        },
        coreApi: {
          tag: "CORE API",
          title: "Express 5 + Prisma",
          metaPrimary: "JWT / RBAC / OpenAPI",
          metaSecondary: "Deposit Isolation",
        },
        ledgerDb: {
          tag: "LEDGER DB",
          title: "Neon Postgres",
          meta: "ACID Daily Close",
        },
      },
    },
  },
  benchmark: {
    eyebrow: "02 · IEEE XPLORE #11804203",
    stackLine: "NestJS / gRPC / Protobuf / AWS EC2 / K6 / Prometheus",
    paperLabel: "IEEE Paper",
    sourceLabel: "Source",
    chart: {
      figureIndex: "FIG 02 · RELATIVE THROUGHPUT (100 VU)",
      peakTag: "+45.9% PEAK gRPC",
      ariaLabel:
        "Relative throughput comparison between gRPC HTTP/2 Protobuf and REST HTTP/1.1 JSON across 1 KB to 1 MB payloads showing the 100 KB Head-of-Line blocking tipping point",
      thresholdLabel: "100 KB HoL",
      grpcLabel: "gRPC (HTTP/2)",
      restLabel: "REST (HTTP/1.1)",
      payloadTicks: ["1 KB", "10 KB", "100 KB", "1 MB"] as readonly string[],
    },
  },
  qris: {
    eyebrow: "03 · PAYMENT PROTOCOL",
    stackLine: "Express / Vue 3 / EMVCo TLV / OpenAPI 3.0",
    repoLabel: "Repository",
    wireSpec: {
      headerLeft: "EMVCO TLV MUTATION",
      headerRight: "STATELESS",
      frames: [
        { tag: "01", len: "02", val: "11 -> 12", desc: "Point of Initiation (Dynamic)" },
        { tag: "54", len: "06", val: "150000", desc: "Injected Transaction Amount" },
        { tag: "63", len: "04", val: "A7C2", desc: "CRC16-CCITT (Poly 0x1021)" },
      ] as readonly WireSpecFrame[],
    },
  },
} as const;

export type CredentialItem = {
  label: string;
  value: string;
};

export type DossierMetric = {
  value: string;
  label: string;
  highlight?: boolean;
};

export const aboutCopy = {
  eyebrow: "ENGINEERING PROFILE",
  heading: "Engineering for correctness under load",
  paragraphs: [
    "Software Engineering graduate (S.Kom., GPA 3.52/4.00, Thesis Grade A) from Telkom University Purwokerto. I architect TypeScript backend systems (NestJS, Express 5, gRPC), relational data models (PostgreSQL, Prisma), full-stack operational interfaces (Next.js, Vue 3, Ionic Capacitor), Python services (FastAPI), and Dockerized deployments.",
    "At PT Ardata Digital Asia (Jul–Oct 2025), I shipped modules for the Eduline educational platform, isolated a payload serialization defect causing mobile force-closes, and standardized request validation pipelines. My thesis benchmark on NestJS microservice transport protocols was presented at the 10th ICITISEE 2026 and indexed in IEEE Xplore.",
  ] as readonly string[],
  credentials: [
    {
      label: "Education",
      value: "B.Eng. Software Engineering (S.Kom.), Telkom University Purwokerto · GPA 3.52/4.00 · Thesis Grade A",
    },
    {
      label: "Industry",
      value: "Web Developer Intern, PT Ardata Digital Asia (Jul–Oct 2025 · Eduline)",
    },
    {
      label: "Publication",
      value: "First Author, 10th ICITISEE 2026 · IEEE Xplore #11804203",
    },
    {
      label: "English (EPrT®)",
      value: "Score 473 · Valid through November 2027",
    },
  ] as readonly CredentialItem[],
  ieeeDossier: {
    badge: "IEEE XPLORE · #11804203",
    venue: "10th ICITISEE 2026",
    title:
      "Comparative Analysis of REST API and gRPC Performance on NestJS Framework-Based Micro-Service Architecture",
    summary:
      "First Author & Conference Presenter · Co-sponsored by IEEE Indonesia Section (Yogyakarta, Nov 5, 2026). Benchmarked NestJS HTTP/1.1 JSON REST against HTTP/2 Protobuf gRPC on AWS EC2 with K6, Prometheus, and Grafana across 1 KB–1 MB payloads and 50–200 VUs.",
    metrics: [
      { value: "144", label: "K6 Load Runs" },
      { value: "+45.9%", label: "Peak gRPC RPS", highlight: true },
      { value: "100 KB", label: "HoL Tipping Pt" },
    ] as readonly DossierMetric[],
    ctaLabel: "Read Paper on IEEE Xplore",
  },
} as const;

export const techStackCopy = {
  eyebrow: "PRODUCTION TOOLING",
  heading: "Technical Stack",
  overviewTab: "Overview",
  tablistAriaLabel: "Inspect technical stack by engineering domain",
} as const;

export const timelineCopy = {
  eyebrow: "CAREER LOG",
  heading: "Experience & Education",
} as const;

export const githubCopy = {
  eyebrow: "PUBLIC TELEMETRY",
  heading: "Open Source",
  handle: "@NaufalAnantaSE",
  fallbackContributions: 653,
  staticStats: {
    repositories: "73",
    stars: "95",
    followers: "40",
  },
  statLabels: {
    repositories: "Repositories",
    stars: "Stars",
    contributions: "Contributions (12M)",
    followers: "Followers",
  },
  graphCaption: "Last 12 months · Public GitHub Graph",
  legend: {
    less: "Less",
    more: "More",
  },
} as const;

export type ContactChannel = {
  label: string;
  href: string;
};

export const contactCopy = {
  eyebrow: "DIRECT CONTACT",
  heading: "Open for backend & full-stack engineering roles",
  subcopy:
    "Backend architecture (NestJS, TypeScript, PostgreSQL, gRPC) and transactional full-stack systems — based in Purwokerto, Indonesia.",
  email: "anantanaufal250@gmail.com",
  copyLabel: "Copy Email",
  copiedLabel: "Copied",
  navAriaLabel: "External profiles and resumes",
  channels: [
    { label: "Resume (EN)", href: socials.cv },
    { label: "CV (ID)", href: socials.cvId },
    { label: "LinkedIn", href: socials.linkedin },
    { label: "GitHub", href: socials.github },
    { label: "IEEE Xplore", href: socials.ieee },
    { label: "Instagram", href: socials.instagram },
  ] as readonly ContactChannel[],
  colophon: {
    name: "Naufal Ananta, S.Kom.",
    location: "Purwokerto, Indonesia",
    circuitLauncher: "Play 3D R34 Circuit",
  },
} as const;

export const navCopy = {
  monogram: "NA",
  brandName: "Naufal Ananta",
  ariaLabel: "Primary",
  items: [
    { id: "work", label: "Work", href: "#work" },
    { id: "about", label: "Profile", href: "#about" },
    { id: "stack", label: "Stack", href: "#stack" },
    { id: "journey", label: "Experience", href: "#journey" },
    { id: "contact", label: "Contact", href: "#contact" },
  ] as const,
  resumeLabel: "Resume",
  cvIdMobileLabel: "CV ID (PDF)",
  modeToggle: {
    to3d: "3D Circuit",
    toEditorial: "Scrollytelling",
    to3dMobile: "3D Circuit Mode",
    toEditorialMobile: "Back to Scrollytelling",
  },
  menuToggleAriaLabel: "Toggle navigation menu",
} as const;
