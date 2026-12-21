import type { Metadata, Viewport } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import "./globals.css";

const sans = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "MIHE ONE", template: "%s · MIHE ONE" },
  description: "MIHE ONE — the intelligent institutional operating system of Melbourne Institute of Higher Education.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0e2140", width: "device-width", initialScale: 1 };

// Light is the default. Applies a saved dark/system theme before first paint so there is no flash.
const themeScript = `try{var t=localStorage.getItem('mihe-theme');if(t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={`${sans.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full bg-bg font-sans text-ink">{children}</body>
    </html>
  );
}
