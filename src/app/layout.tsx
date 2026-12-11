import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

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
  themeColor: "#0b0c0e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--paper)] text-[var(--ink-primary)]">
        <a
          href="#about"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0b0c0e]"
        >
          Skip to portfolio content
        </a>
        {children}
      </body>
    </html>
  );
}
