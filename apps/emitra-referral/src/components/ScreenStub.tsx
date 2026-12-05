"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import type { ScreenDef } from "@/lib/screens";

export function ScreenStub({ screen }: { screen: ScreenDef }) {
  const { t } = useI18n();
  return (
    <main className="mx-auto max-w-md p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        #{screen.id} · {screen.section}
      </p>
      <h1 className="mt-1 text-2xl font-semibold">{screen.title}</h1>
      <div className="mt-4 rounded-xl border border-dashed border-line bg-surface p-4">
        <p className="text-sm font-medium text-warning">{t.stub.pending}</p>
        <p className="mt-1 text-sm text-muted">{t.stub.note}</p>
        <p className="mt-3 text-sm">{screen.includes}</p>
      </div>
      <Link href="/screens" className="mt-6 inline-block text-sm text-brand underline">
        All screens
      </Link>
    </main>
  );
}

export function NotFoundStub() {
  return (
    <main className="mx-auto max-w-md p-6 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Link href="/screens" className="mt-4 inline-block text-brand underline">All screens</Link>
    </main>
  );
}
