import type { Metadata } from "next";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "NebulaSRE — Autonomous SRE & Incident War-Room Agent",
  description:
    "AI-powered incident triage, GPU log deduplication, live Tavily CVE research, NVIDIA Nemotron root-cause analysis, and Composio remediation on Nebius Token Factory.",
  keywords: [
    "Nebius Token Factory",
    "Nebius AI Cloud",
    "NVIDIA Nemotron",
    "Tavily",
    "Composio",
    "Autonomous SRE",
    "Incident Response",
    "Root Cause Analysis",
  ],
  openGraph: {
    title: "NebulaSRE — Autonomous SRE & Incident War-Room Agent",
    description:
      "Turn raw production stack traces into cited NVIDIA Nemotron root-cause analysis and one-click Slack, GitHub, Linear, and Notion actions.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NebulaSRE — Autonomous Incident War-Room",
    description:
      "Powered by Nebius Token Factory, NVIDIA Nemotron, Tavily, and Composio.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen overflow-x-hidden font-sans antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
