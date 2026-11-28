import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppFrame } from "@/components/chrome";
import { PlayerEngine, FullPlayer } from "@/components/player";
import { GuestGateSheet, ReportSheet, ShareSheet, Toasts } from "@/components/sheets";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Podwiser", template: "%s · Podwiser" },
  description: "Discover the right podcast episodes, understand what was said, and turn ideas into action.",
  applicationName: "Podwiser",
  appleWebApp: { capable: true, title: "Podwiser", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f3f6fc",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="light" data-text-size="md" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased`}>
        <AppFrame>
          {children}
          <PlayerEngine />
          <FullPlayer />
          <GuestGateSheet />
          <ShareSheet />
          <ReportSheet />
          <Toasts />
        </AppFrame>
      </body>
    </html>
  );
}
