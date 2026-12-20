import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-mono-face", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "MIHE ONE", template: "%s · MIHE ONE" },
  description: "MIHE ONE — the intelligent institutional operating system of Melbourne Institute of Higher Education.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#102740", width: "device-width", initialScale: 1 };

// Applies the saved theme before first paint so there is no flash.
const themeScript = `try{var t=localStorage.getItem('mihe-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={`${inter.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full bg-bg font-sans text-ink">{children}</body>
    </html>
  );
}
