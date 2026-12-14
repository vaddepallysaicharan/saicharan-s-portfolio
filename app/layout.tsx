import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const comfortaa = localFont({
  src: "./fonts/comfortaa-latin.woff2",
  weight: "300 700",
  variable: "--font-comfortaa",
  display: "swap",
});

const siteUrlRaw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const metadataBaseUrl = (() => {
  for (const raw of [siteUrlRaw, process.env.RENDER_EXTERNAL_URL]) {
    if (!raw) continue;
    try { const url = new URL(raw); if (url.protocol === "https:" || url.protocol === "http:") return url; } catch { /* ignore malformed configuration */ }
  }
  return undefined;
})();

const TITLE = "Vaddepally Saicharan | Developer Portfolio";
const DESCRIPTION =
  "Computer Science and Data Science student exploring software development, artificial intelligence, web applications and practical technology projects.";

export const metadata: Metadata = {
  ...(metadataBaseUrl
    ? {
        metadataBase: metadataBaseUrl,
        alternates: { canonical: "/" },
      }
    : {}),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "Vaddepally Saicharan",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${comfortaa.className} ${comfortaa.variable}`}>
      <body>{children}</body>
    </html>
  );
}
