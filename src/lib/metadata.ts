import type { Metadata } from "next";
import { socials } from "./data";

export const siteUrl = "https://www.naufalananta.software";

const defaultTitle = "Naufal Ananta, S.Kom. — Backend & Full-Stack Systems Engineer";
const defaultDescription =
  "Backend & Full-Stack Systems Engineer (NestJS, TypeScript, PostgreSQL, gRPC). IEEE Xplore #11804203 author building transactional POS & EMVCo QRIS systems.";
const socialDescription =
  "NestJS, TypeScript, PostgreSQL, and gRPC engineer. First-author IEEE Xplore #11804203 benchmark (+45.9% gRPC RPS), 3-app POS ledger suite, and stateless EMVCo QRIS gateway.";

export const siteMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: siteUrl,
  },
  title: {
    default: defaultTitle,
    template: "%s | Naufal Ananta",
  },
  description: defaultDescription,
  keywords: [
    "Naufal Ananta",
    "Ananta Naufal",
    "NaufalAnantaSE",
    "Backend Systems Engineer",
    "Full-Stack Engineer",
    "NestJS",
    "TypeScript",
    "PostgreSQL",
    "gRPC",
    "Protobuf",
    "Express 5",
    "Prisma",
    "Next.js",
    "Vue 3",
    "Rust WebAssembly",
    "RAG",
    "EMVCo QRIS",
    "IEEE Xplore",
    "Microservices",
    "Indonesia",
  ],
  authors: [{ name: "Naufal Ananta", url: siteUrl }],
  creator: "Naufal Ananta",
  publisher: "Naufal Ananta",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: defaultTitle,
    description: socialDescription,
    siteName: "Naufal Ananta",
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: socialDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: "Naufal Ananta",
      alternateName: ["Naufal Ananta, S.Kom.", "Ananta Naufal", "NaufalAnantaSE"],
      url: siteUrl,
      email: socials.email,
      jobTitle: "Backend & Full-Stack Systems Engineer",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Purwokerto",
        addressCountry: "ID",
      },
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: "Telkom University Purwokerto",
      },
      knowsAbout: [
        "Backend Systems Architecture",
        "TypeScript",
        "NestJS",
        "Express.js",
        "gRPC",
        "Protocol Buffers",
        "PostgreSQL",
        "Prisma ORM",
        "Next.js",
        "Vue 3",
        "FastAPI",
        "Rust",
        "WebAssembly",
        "Retrieval-Augmented Generation (RAG)",
        "Docker",
        "Microservices Performance Engineering",
        "EMVCo QRIS Payment Protocols",
        "Load Testing and Observability",
      ],
      sameAs: [
        socials.github,
        socials.linkedin,
        socials.instagram,
        socials.ieee,
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "Naufal Ananta — Backend & Full-Stack Systems Engineer",
      alternateName: ["Ananta Naufal Portfolio", "naufalananta.software", "anantanaufal.tech"],
      description: defaultDescription,
      inLanguage: "en",
      publisher: { "@id": `${siteUrl}/#person` },
    },
    {
      "@type": "ScholarlyArticle",
      "@id": socials.ieee,
      url: socials.ieee,
      identifier: "IEEE Xplore #11804203",
      headline:
        "Comparative Analysis of REST API and gRPC Performance on NestJS Framework-Based Micro-Service Architecture",
      datePublished: "2026-11-05",
      author: { "@id": `${siteUrl}/#person` },
      publisher: {
        "@type": "Organization",
        name: "IEEE",
      },
      publication: {
        "@type": "PublicationEvent",
        name: "10th ICITISEE 2026 (IEEE Indonesia Section)",
        startDate: "2026-11-05",
        location: {
          "@type": "Place",
          name: "Yogyakarta, Indonesia",
        },
      },
      about: [
        "REST API",
        "gRPC",
        "NestJS",
        "Microservices",
        "HTTP/2 Head-of-Line Blocking",
      ],
    },
  ],
} as const;
