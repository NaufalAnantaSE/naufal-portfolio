---
id: "experience-ardata-intern"
title: "PT Ardata Digital Asia — Web Developer Intern (Eduline)"
category: "experience"
tags: ["experience", "internship", "magang", "ardata", "eduline", "nextjs", "nodejs", "sql", "rest-api", "debugging"]
source_label: "Career Experience · LinkedIn & CV"
source_url: "https://www.linkedin.com/in/naufal-ananta04/"
updated_at: "2026-12-18"
visibility: "public"
priority: 1.0
---

# Industry Experience — PT Ardata Digital Asia

## Role Overview (Pengalaman Magang Industri)

- **Company / Perusahaan:** PT Ardata Digital Asia
- **Role / Posisi:** Web Developer Intern (Magang Web Developer — Backend & Full-Stack)
- **Duration / Periode:** July 2025 – October 2025 (4 months)
- **Location / Lokasi:** Central Java, Indonesia
- **Product / Produk:** **Eduline** — a production educational technology platform serving active web and mobile users
- **Core Stack Used:** `Next.js`, `Node.js`, `TypeScript` / `JavaScript`, `RESTful APIs`, `SQL`, collaborative `Git` workflows

## Key Engineering Contributions & Production Impact

During his internship at **PT Ardata Digital Asia**, Naufal operated directly on live production codebases for the **Eduline** educational platform rather than isolated toy tasks. His primary contributions focused on reliability, contract discipline, and cross-client stability:

1. **Root-Cause Debugging of High-Severity Mobile Crash (Perbaikan Bug Force-Close Mobile):**
   - Active mobile users on the Eduline platform experienced recurring application force-closes traced back to backend API behavior.
   - Naufal investigated the end-to-end request/response path and isolated a **backend API payload serialization anomaly** where inconsistent field shapes and types broke strict mobile client deserialization.
   - Fixing the serialization contract on the backend eliminated the crash trigger and directly restored production stability for mobile users without requiring disruptive client-side hotfixes.

2. **Cross-Service Request Validation & Response Schema Standardization:**
   - Standardized backend input validation, error response payloads, and consistent JSON response schemas across web and mobile consumers.
   - Reduced contract drift between API handlers and frontend/mobile clients, making regressions easier to catch before deployment.

3. **Relational SQL Optimization & Full-Stack Module Delivery:**
   - Engineered and maintained full-stack product modules using **Next.js**, **Node.js**, and **RESTful APIs** within a collaborative Git branching and review workflow.
   - Tuned relational **SQL** queries to keep read/write latency predictable and preserve relational data integrity across platform modules.

## Engineering Takeaways Carried Into Subsequent Systems

The Eduline internship reinforced three architectural habits visible across Naufal's later flagship systems (Londri POS, IEEE gRPC Benchmark, and Dynamic QRIS Gateway):

- **Strict API & Type Contracts First:** Enforcing predictable JSON/OpenAPI/Protobuf schemas prevents silent deserialization crashes across heterogeneous clients (Next.js web, Vue dashboards, and Android apps).
- **Root-Cause Verification Over Surface Patches:** Tracing defects down to wire-level payload serialization and SQL execution plans rather than applying fragile frontend try/catch workarounds.
- **Cross-Team Production Readiness:** Shipping scoped, reviewable Git commits with clear validation boundaries and backward-compatible schema changes.
