import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import {
  Anton,
  Red_Hat_Display,
  Red_Hat_Mono,
  Red_Hat_Text,
} from "next/font/google";
import "./globals.css";

const displayCondensed = Anton({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-display",
});

const displayHeading = Red_Hat_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
});

const sans = Red_Hat_Text({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const mono = Red_Hat_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "BriefReady — Turn Messy Requests into Grounded Project Briefs",
  description:
    "Paste any project request and get a structured draft brief powered by Gemini's Goldfish & Elephant specialist prompts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${displayCondensed.variable} ${displayHeading.variable} ${sans.variable} ${mono.variable}`}
    >
      <body className="min-h-screen bg-[#0B0C0C] font-sans text-[#F4F4F4] antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
