import type { Metadata } from "next";
import { Comfortaa } from "next/font/google";
import "./globals.css";

const comfortaa = Comfortaa({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-comfortaa",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vaddepally Saicharan — Developer Portfolio",
  description:
    "Developer Portfolio of Vaddepally Saicharan — Developer, Creator, and Technology Enthusiast.",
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
