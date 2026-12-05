import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { StoreProvider } from "@/lib/store";
import { ServiceWorker } from "@/components/ServiceWorker";
import { Toaster } from "@/components/ui";

export const metadata: Metadata = {
  title: { default: "eMitra Referral Workspace", template: "%s · eMitra Referral" },
  description: "Submit and track RTO registration referrals, commission and weekly settlements.",
  applicationName: "eMitra Referral",
  appleWebApp: { capable: true, title: "eMitra Referral", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0b2a5b", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <StoreProvider>
            {children}
            <Toaster />
          </StoreProvider>
          <ServiceWorker />
        </LanguageProvider>
      </body>
    </html>
  );
}
