---
id: "skills-engineering-philosophy"
title: "Technical Stack, Engineering Philosophy & Agentic Workflows"
category: "skills"
tags: ["skills", "tech-stack", "backend", "fullstack", "nestjs", "postgresql", "docker", "observability", "testing", "mcp", "philosophy"]
source_label: "Technical Capabilities · Portfolio"
source_url: "https://www.naufalananta.software/#stack"
updated_at: "2026-12-18"
visibility: "public"
priority: 1.0
---

# Technical Stack, Engineering Philosophy & Modern AI Workflows

## Core Technical Stack Matrix (Keahlian Teknis)

Naufal builds production systems primarily in the **TypeScript/Node.js** and **Python** ecosystems, backed by relational SQL engineering, containerized infrastructure, and observability instrumentation:

- **Programming Languages (Bahasa Pemrograman):** TypeScript (primary), JavaScript (ES6+), Python, SQL (PostgreSQL/MySQL/SQLite), PHP, Go (basic), Rust (WASM/CLI indexing), Bash/Shell.
- **Backend & Protocol Architecture:**
  - **NestJS:** Modular dependency injection, REST APIs, and HTTP/2 gRPC microservices (`@nestjs/microservices`, `@grpc/grpc-js`, `proto3`).
  - **Express.js & Node.js:** Express 5 modular RBAC POS APIs, OpenAPI 3.0 contracts, stateless EMVCo wire-protocol gateways, and streaming Node.js handlers.
  - **Python (`FastAPI`):** Async REST endpoints, data processing scripts, and automation workers.
  - **Laravel (PHP):** Structured MVC and relational web backends.
- **Frontend & Cross-Platform Mobile:**
  - **Next.js (App Router) & React 19:** Financial admin dashboards, Server Actions, SSR SEO, TanStack Query v5, Zustand v5, Recharts, and Three.js / React Three Fiber interactive scenes.
  - **Vue 3 & Vite:** Fast SPA cashier interfaces and interactive API documentation portals.
  - **Ionic 8 + Capacitor Android:** Cross-platform Android staff operational APKs with native plugins (`NativeWifi`, MLKit barcode scanning).
  - **Styling:** Tailwind CSS (v3/v4), token-driven responsive design systems, WCAG AA contrast discipline.
- **Databases, ORMs & Caching:**
  - **PostgreSQL (including Neon Serverless):** ACID transactional ledgers, raw SQL CTEs, explicit timezone bucketing (`Asia/Jakarta`), point-in-time receivables aging, and composite B-tree indexing.
  - **ORMs:** Prisma ORM (schema migrations, `BigInt` IDs, `$queryRaw`), TypeORM, SQLAlchemy.
  - **Additional Datastores:** MySQL, SQLite (and `sql.js` WebAssembly), Redis (Upstash REST caching & sliding-window rate limiting), MongoDB.
- **DevOps, Cloud & Observability (Infrastruktur & Monitoring):**
  - **Containers & Compute:** Docker & Docker Compose (multi-stage Alpine images, host-network benchmarking), AWS EC2, Linux (Ubuntu), Nginx reverse proxying.
  - **Testing & Telemetry:** Grafana K6 load testing (`k6/http`, `k6/net/grpc`), Prometheus metric scraping (`node_exporter`), Grafana dashboards, `node:test`, Vitest, Cypress, `dependency-cruiser`, and GitHub Actions CI/CD.
- **Enterprise AI & Agentic Engineering Tooling:**
  - **Model Context Protocol (MCP) & LLM APIs:** Building structured tool-calling integrations, Hybrid RAG retrieval pipelines, and fail-closed prompt/output firewalls.
  - **Agentic Development Tools:** Antigravity (AGY), Hermes Agent, OpenClaw, Claude Code, OpenAI Codex CLI, IBM Granite, and OpenAPI / Swagger specs.

## Engineering Philosophy (Filosofi Rekayasa Perangkat Lunak)

1. **Contract-First Systems Discipline (Disiplin Kontrak & Arsitektur):**
   - Every service boundary is guarded by machine-readable schemas (`OpenAPI 3.0`, `Protobuf v3`, `Zod`, `Prisma`) so frontend, mobile, and backend teams never suffer silent payload drift.
   - Module boundaries are verified statically (`dependency-cruiser`), and financial math never touches IEEE-754 floats — using PostgreSQL `numeric(20,2)::text` plus Node.js `BigInt` integer cents instead.

2. **Measured Evidence Over Assumptions (Berbasis Bukti & Pengukuran):**
   - Architectural choices are backed by benchmarks and telemetry: e.g., executing 144 automated K6 runs with Prometheus/Grafana monitoring to uncover the exact 100 KB HTTP/2 TCP Head-of-Line Blocking tipping point rather than repeating generic blog advice.
   - Builds and fixes are verified against real compilers, tests, and browser/runtime checks (`tsc --noEmit`, `eslint`, `next build`, `node:test`, `vitest`, `cargo test`).

3. **Fail-Closed Security & Honest Scope Boundaries:**
   - Default to fail-closed middleware, least-privilege RBAC, read-only sandboxes (such as `coding-the-game`'s SQLite WASM keyword firewall), native hardware verification (Wi-Fi BSSID attendance checks), and explicit operational scope (making the Dynamic QRIS EMVCo Gateway stateless and generate-only instead of relying on fragile portal scraping).

4. **Restrained, Operational UI Craft:**
   - Interfaces prioritize operator clarity, mobile-first ergonomics, fast SSR initial loads (lazy-loading heavy 3D WebGL bundles on demand), and accessible typography over decorative clutter.

5. **High-Leverage Agentic Engineering with Human Accountability:**
   - Uses modern AI agent workflows (Antigravity, Hermes Agent, OpenClaw, Claude Code, Codex CLI, MCP) to accelerate boilerplate, research, and test coverage while retaining strict human ownership over architecture, security invariants, privacy boundaries, and final production verification.
