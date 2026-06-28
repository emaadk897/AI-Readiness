import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/top-nav";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display-g",
  display: "swap",
});
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body-g", display: "swap" });
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-g",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Crucible — train your AI-collaboration skill: Coder → Clauder → Super-Clauder",
  description:
    "A deliberate-practice arena for agentic engineering. Train from Coder to Super-Clauder on real, company-aligned problems — graded on the code you ship, not rote algorithms.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-bg text-text antialiased">
        <TopNav />
        <main>{children}</main>
      </body>
    </html>
  );
}
