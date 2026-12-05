"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Phone, MessageCircle, ShieldCheck, Clock } from "lucide-react";
import { decodeTrack } from "@/lib/track";
import { Card, Timeline, fmtDate, fmtDateTime, Btn, Banner } from "@/components/ui";

/** Screen 34 – Customer Tracking Page (no login, masked details) */
function Inner() {
  const d = useSearchParams().get("d");
  const p = useMemo(() => (d ? decodeTrack(d) : null), [d]);
  if (!p) {
    return <main className="mx-auto max-w-md p-6 text-center"><h1 className="text-xl font-semibold">Tracking link is invalid</h1><p className="text-sm text-muted">Please ask your eMitra centre to share the link again.</p></main>;
  }
  return (
    <main className="mx-auto min-h-dvh max-w-md">
      <header className="bg-navy px-5 pb-6 pt-8 text-white">
        <div className="text-xs opacity-80">eMitra Referral · Application Status</div>
        <h1 className="mt-1 text-2xl font-bold">{p.id}</h1>
        <div className="text-sm opacity-90">{p.s.join(", ")}</div>
      </header>
      <div className="-mt-4 space-y-4 px-4 pb-10">
        <Card>
          <div className="text-xs text-muted">Current status / वर्तमान स्थिति</div>
          <div className="text-xl font-bold text-navy">{p.st}</div>
          <div className="mt-2 flex items-center gap-2 text-sm text-muted"><Clock className="size-4" /> Expected by {fmtDate(p.eta)}</div>
          {p.dl ? <div className="mt-2"><Banner tone="orange">{p.dl}</Banner></div> : null}
        </Card>
        <Card>
          <div className="mb-3 text-sm font-semibold">Progress</div>
          <Timeline items={p.tl.map((t) => ({ title: t.l, sub: t.at ? fmtDateTime(t.at) : t.d === 1 ? "In progress" : undefined, state: t.d === 2 ? "done" : t.d === 1 ? "current" : "todo" }))} />
        </Card>
        <Card>
          <div className="text-xs text-muted">Customer</div>
          <div className="font-semibold">{p.n}</div>
          <div className="text-sm text-muted">{p.m}</div>
          <div className="mt-2 flex items-center gap-1 text-xs text-muted"><ShieldCheck className="size-3.5" /> Details are masked for your privacy</div>
        </Card>
        <Card>
          <div className="text-xs text-muted">Your eMitra centre</div>
          <div className="font-semibold">{p.c}</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Btn variant="outline" icon={Phone} href={`tel:+91${p.cp}`}>Call</Btn>
            <Btn icon={MessageCircle} href={`https://wa.me/91${p.cp}?text=${encodeURIComponent(`Status of ${p.id}?`)}`}>WhatsApp</Btn>
          </div>
        </Card>
        <p className="text-center text-xs text-muted">Status as of {fmtDateTime(p.u)}</p>
      </div>
    </main>
  );
}

export default function Track() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
