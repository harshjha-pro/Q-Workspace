"use client";

import { useParams } from "next/navigation";
import { BadgeCheck, Briefcase, CheckCircle2, ChevronRight, FileText, Flag, Globe, ShieldCheck } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { NotFound } from "@/components/episode";
import { people } from "@/data/people";
import { useUI } from "@/lib/store";

export default function VerifiedSources() {
  const { id } = useParams<{ id: string }>();
  const p = people.find((x) => x.id === id);
  const toast = useUI((s) => s.toast);
  const openReport = useUI((s) => s.openReport);
  if (!p) return <NotFound what="person" />;
  return (
    <Page>
      <Header title="Verified Sources" />
      <div className="px-5 pt-6">
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white">
            <ShieldCheck className="h-9 w-9" />
          </span>
          <h1 className="mt-4 text-xl font-bold">Trusted Information</h1>
          <p className="mt-1 text-muted">This person&apos;s information is verified from multiple sources.</p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-success-soft px-4 py-2 text-sm font-semibold text-success">
            <CheckCircle2 className="h-4 w-4" /> Last verified: {p.lastVerified}
          </p>
        </div>

        <h2 className="mt-8 font-bold">Official Links</h2>
        <div className="mt-2 overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)]">
          {p.links.map((l) => (
            <button key={l.label} type="button" onClick={() => toast("Links are added by editors (M3)")} className="flex w-full items-center gap-3 border-b border-border p-4 text-left last:border-0">
              {l.kind === "website" ? <Globe className="h-5 w-5 text-muted" /> : <Briefcase className="h-5 w-5 text-muted" />}
              <span className="flex-1 font-medium">{l.label}</span>
              <ChevronRight className="h-5 w-5 text-subtle" />
            </button>
          ))}
        </div>

        <h2 className="mt-6 font-bold">Sources</h2>
        <div className="mt-2 overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)]">
          {p.sources.map((s) => (
            <div key={s.name} className="flex items-center gap-3 border-b border-border p-4 last:border-0">
              <FileText className="h-5 w-5 text-muted" />
              <span className="flex-1">
                <span className="block font-medium">{s.name}</span>
                {s.verified && <span className="text-sm font-semibold text-success">Verified</span>}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-softer p-4">
          <BadgeCheck className="h-6 w-6 text-brand" />
          <p className="text-sm">
            Information verified by our editorial team. <span className="text-muted">“Verified” means each fact above was checked against at least two listed sources.</span>
          </p>
        </div>
        <button type="button" onClick={() => openReport("person")} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted">
          <Flag className="h-4 w-4" /> Report incorrect information
        </button>
      </div>
    </Page>
  );
}
