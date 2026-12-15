import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const siteUrl = "https://www.naufalananta.software";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: siteUrl,
  },
  title: {
    default: "Naufal Ananta, S.Kom. — Software Engineer",
    template: "%s | Naufal Ananta",
  },
  description:
    "Naufal Ananta (S.Kom.) is an IEEE Xplore published Software Engineer from Indonesia specializing in scalable backend architectures, full-stack web applications (NestJS, Express, Next.js, Vue 3, FastAPI), microservices, and cloud infrastructure.",
  keywords: [
    "Naufal Ananta",
    "Software Engineer",
    "Backend Engineer",
    "Full-Stack Developer",
    "IEEE Xplore",
    "NestJS",
    "Next.js",
    "FastAPI",
    "Microservices",
    "gRPC",
    "Indonesia",
  ],
  authors: [{ name: "Naufal Ananta", url: siteUrl }],
  creator: "Naufal Ananta",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: "Naufal Ananta, S.Kom. — Software Engineer",
    description:
      "IEEE Xplore published Software Engineer building high-throughput backend systems, full-stack applications, and distributed microservices.",
    siteName: "Naufal Ananta Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Naufal Ananta, S.Kom. — Software Engineer",
    description:
      "IEEE Xplore published Software Engineer building high-throughput backend systems, full-stack applications, and distributed microservices.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export const viewport: Viewport = {
  themeColor: "#050506",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: "Naufal Ananta",
      alternateName: "Naufal Ananta, S.Kom.",
      url: siteUrl,
      email: "mailto:anantanaufal250@gmail.com",
      jobTitle: "Backend & Full-Stack Software Engineer",
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: "Telkom University Purwokerto",
      },
      knowsAbout: [
        "TypeScript",
        "NestJS",
        "Express.js",
        "Next.js",
        "Vue 3",
        "Python",
        "FastAPI",
        "PostgreSQL",
        "gRPC",
        "Docker",
        "Microservices",
        "AI Agents",
        "Model Context Protocol",
        "Antigravity",
        "Hermes Agent",
        "OpenClaw",
        "Claude Code",
        "OpenAI Codex",
        "9Router",
      ],
      sameAs: [
        "https://github.com/NaufalAnantaSE",
        "https://www.linkedin.com/in/naufal-ananta04/",
        "https://www.instagram.com/naufal_ananta_",
        "https://ieeexplore.ieee.org/abstract/document/11804203",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "Naufal Ananta Portfolio",
      publisher: { "@id": `${siteUrl}/#person` },
    },
    {
      "@type": "ScholarlyArticle",
      "@id": "https://ieeexplore.ieee.org/abstract/document/11804203",
      url: "https://ieeexplore.ieee.org/abstract/document/11804203",
      headline:
        "Comparative Analysis of REST API and gRPC Performance on NestJS Framework-Based Micro-Service Architecture",
      author: { "@id": `${siteUrl}/#person` },
      isPartOf: {
        "@type": "PublicationEvent",
        name: "10th ICITISEE 2026 (IEEE Indonesia Section)",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--paper)] text-[var(--ink-primary)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <a
          href="#work"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-[var(--ink-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--paper)]"
        >
          Skip to portfolio content
        </a>
        {children}
      </body>
    </html>
  );
}
