import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/chat": [
      "./src/lib/rag/rag_core.wasm",
      "./src/lib/rag/knowledge.bin",
      "./src/lib/rag/index-manifest.json",
    ],
  },
  outputFileTracingExcludes: {
    "/api/chat": ["./rag-engine/**"],
  },
};

export default nextConfig;
