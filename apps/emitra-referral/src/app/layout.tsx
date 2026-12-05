import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { ServiceWorker } from "@/components/ServiceWorker";

export const metadata: Metadata = {
  title: { default: "eMitra Referral", template: "%s · eMitra Referral" },
  description: "Submit and track RTO registration referrals, commission and weekly settlements.",
  applicationName: "eMitra Referral",
  appleWebApp: { capable: true, title: "eMitra Referral", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#1f4e79",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          {children}
          <ServiceWorker />
        </LanguageProvider>
      </body>
    </html>
  );
}
