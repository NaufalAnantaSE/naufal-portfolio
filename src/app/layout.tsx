import type { Metadata, Viewport } from "next";
import { Kanit } from "next/font/google";
import "./globals.css";

const kanit = Kanit({
  variable: "--font-kanit",
  subsets: ["latin", "thai"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

const siteUrl = "https://www.naufalananta.software";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Naufal Ananta, S.Kom. — Backend & Full-Stack Software Engineer",
    template: "%s | Naufal Ananta",
  },
  description:
    "Naufal Ananta (S.Kom.) is a Software Engineer from Indonesia specializing in scalable backend architectures, full-stack web applications (NestJS, Express, Next.js, Vue 3, FastAPI), microservices, and cloud infrastructure.",
  keywords: [
    "Naufal Ananta",
    "Software Engineer",
    "Backend Engineer",
    "Full-Stack Developer",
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
      "Building scalable backend systems, full-stack applications, distributed microservices, and AI-powered tooling.",
    siteName: "Naufal Ananta Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Naufal Ananta, S.Kom. — Backend & Full-Stack Software Engineer",
    description:
      "Building scalable backend systems, full-stack applications, distributed microservices, and AI-powered tooling.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export const viewport: Viewport = {
  themeColor: "#090909",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${kanit.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#090909] text-neutral-100">
        {children}
        <div className="noise-overlay" aria-hidden />
      </body>
    </html>
  );
}
