import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const siteUrl = "https://www.naufalananta.software";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Naufal Ananta, S.Kom. — Backend & Full-Stack Software Engineer",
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
    title: "Naufal Ananta, S.Kom. — Backend & Full-Stack Software Engineer",
    description:
      "IEEE Xplore published Software Engineer building high-throughput backend systems, full-stack applications, and distributed microservices.",
    siteName: "Naufal Ananta Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Naufal Ananta, S.Kom. — Backend & Full-Stack Software Engineer",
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
  themeColor: "#0a0c10",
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
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--paper)] text-[var(--ink-primary)]">
        <a
          href="#about"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip 3D arena to portfolio content
        </a>
        {children}
        <div className="noise-overlay" aria-hidden />
      </body>
    </html>
  );
}
