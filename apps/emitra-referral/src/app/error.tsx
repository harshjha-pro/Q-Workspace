"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

/** Last-resort error screen: data stays on the phone, offer retry or go home. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 bg-white px-6 text-center">
      <AlertTriangle className="size-12 text-warning" />
      <h1 className="text-xl font-bold text-navy">Something went wrong · कुछ गलत हो गया</h1>
      <p className="text-sm text-muted">Your drafts and data are safe on this phone. Please try again. · आपका डेटा इस फ़ोन पर सुरक्षित है।</p>
      <button onClick={reset} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 font-semibold text-white"><RotateCcw className="size-4" />Try again · पुनः प्रयास</button>
      <a href="/" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line px-4 font-semibold text-ink"><Home className="size-4" />Home · होम</a>
    </main>
  );
}
