"use client";

import type { ReactNode } from "react";
import { Apple } from "lucide-react";
import { Button } from "@/components/ui";
import { Header } from "@/components/chrome";

export function GoogleG({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Google and Apple sign-in, shown on both Create Account and Welcome Back (design fix). */
export function SocialButtons({ onDone }: { onDone: () => void }) {
  return (
    <div className="space-y-3">
      <Button variant="outline" block className="border-border text-text" onClick={onDone}>
        <GoogleG /> Continue with Google
      </Button>
      <Button variant="outline" block className="border-border text-text" onClick={onDone}>
        <Apple className="fill-current" /> Continue with Apple
      </Button>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-sm text-subtle">
      <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function AuthLayout({ children, back = true, step }: { children: ReactNode; back?: boolean; step?: string }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      {back ? <Header variant="plain" className="bg-surface" title={step && <span className="text-sm font-semibold text-muted">{step}</span>} /> : <div className="pt-safe h-6" />}
      <main className="flex flex-1 flex-col px-6 pb-8">{children}</main>
    </div>
  );
}
