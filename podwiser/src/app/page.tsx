"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "@/components/ui";
import { useSession } from "@/lib/store";

/** Splash: logo, tagline and a loading indicator, then routes to Welcome or Home. */
export default function Splash() {
  const router = useRouter();
  const status = useSession((s) => s.status);
  useEffect(() => {
    const t = setTimeout(() => router.replace(status === "none" ? "/welcome" : "/home"), 1400);
    return () => clearTimeout(t);
  }, [router, status]);

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-navy text-white">
      <svg className="absolute bottom-0 left-0 w-full opacity-70" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden>
        <path d="M0 200 C 120 120, 220 260, 400 120 L400 260 L0 260 Z" fill="#1e6fe8" opacity="0.35" />
        <path d="M0 230 C 150 160, 250 280, 400 170 L400 260 L0 260 Z" fill="#1e6fe8" opacity="0.5" />
      </svg>
      <div className="relative flex flex-col items-center animate-fade-up">
        <LogoMark className="h-24" />
        <p className="mt-3 text-5xl font-extrabold tracking-tight">Podwiser</p>
        <p className="mt-4 text-center text-xl leading-snug text-white/85">
          Listen. Learn.
          <br />
          Take Action.
        </p>
      </div>
      <div className="absolute bottom-[12%] h-10 w-10 rounded-full border-[3px] border-white/15 border-t-[#3b86f5] [animation:splash-spin_0.9s_linear_infinite]" role="status" aria-label="Loading" />
    </main>
  );
}
