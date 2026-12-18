import type { NextConfig } from "next";

const CANONICAL_ORIGIN = "https://www.naufalananta.software";
const REDIRECT_ALIAS_HOSTS = [
  "naufalananta.software",
  "naufalananta.cv",
  "www.naufalananta.cv",
  "anantanaufal.tech",
  "www.anantanaufal.tech",
] as const;

const nextConfig: NextConfig = {
  async redirects() {
    return REDIRECT_ALIAS_HOSTS.map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: `${CANONICAL_ORIGIN}/:path*`,
      permanent: true,
    }));
  },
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
