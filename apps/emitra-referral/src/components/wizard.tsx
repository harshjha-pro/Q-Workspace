"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import type { DB, Draft, DocReq } from "@/lib/store/types";
import { Screen, useParam } from "./ui";

export const STEPS = ["services", "customer", "details", "documents", "amount", "consent", "review"] as const;

export function requiredDocs(db: DB, d: Draft): (DocReq & { serviceId: string })[] {
  const all = d.serviceIds.flatMap((sid) => (db.services.find((s) => s.id === sid)?.docs ?? []).map((q) => ({ ...q, serviceId: sid })));
  return [...new Map(all.map((q) => [q.name, q])).values()];
}

export function draftProgress(db: DB, d: Draft) {
  const reqs = requiredDocs(db, d);
  const req = reqs.filter((q) => q.required);
  const checks = [
    { ok: d.serviceIds.length > 0, step: "services", label: "Select services" },
    { ok: !!d.customer.name && /^[6-9]\d{9}$/.test(d.customer.mobile), step: "customer", label: "Customer details" },
    { ok: d.serviceIds.every((sid) => (db.services.find((s) => s.id === sid)?.fields ?? []).filter((f) => f.enabled && f.required).every((f) => d.info[sid]?.[f.key])), step: "details", label: "Service information" },
    { ok: req.every((q) => d.docs.some((x) => x.reqId === q.id || x.reqName === q.name)), step: "documents", label: "Upload documents" },
    { ok: d.amountCollected != null, step: "amount", label: "Amount collected" },
    { ok: d.consent, step: "consent", label: "Customer consent" },
  ];
  const done = checks.filter((c) => c.ok).length;
  const firstMissing = checks.find((c) => !c.ok);
  return { pct: Math.round((done / checks.length) * 100), next: firstMissing?.label ?? "Review & submit", step: firstMissing?.step ?? "review" };
}

export function draftResumeUrl(db: DB, d: Draft) {
  const step = draftProgress(db, d).step;
  return step === "services" ? `/partner/new/?d=${d.id}` : `/partner/new/${step}/?d=${d.id}`;
}

export const stepUrl = (step: (typeof STEPS)[number] | "uploads" | "capture" | "submitted" | "duplicate", id: string, extra = "") =>
  step === "services" ? `/partner/new/?d=${id}${extra}` : `/partner/new/${step}/?d=${id}${extra}`;

export function useDraft() {
  const id = useParam("d");
  const { db, act } = useStore();
  const draft = db.drafts.find((x) => x.id === id) ?? null;
  const update = (fn: Parameters<typeof act.updateDraft>[1]) => id && act.updateDraft(id, fn);
  return { id: id ?? "", draft, update };
}

export function WizardScreen({ title, step, children, footer, draft }: { title: string; step: number; children: ReactNode; footer?: ReactNode; draft: Draft | null }) {
  const L = useL();
  const router = useRouter();
  // Only bounce when the draft never existed (bad link). A draft that disappears
  // because it was just submitted must not override the submit navigation.
  const seen = useRef(false);
  if (draft) seen.current = true;
  useEffect(() => {
    if (draft === null && !seen.current) router.replace("/partner/new/");
  }, [draft, router]);
  if (!draft) return null;
  return (
    <Screen
      title={title}
      back
      sub={`${L("Step", "चरण")} ${step + 1} ${L("of", "का")} ${STEPS.length} · ${L("auto-saved", "अपने आप सहेजा")}`}
      right={draft.training ? <span className="flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-ink"><GraduationCap className="size-3.5" />DEMO</span> : null}
      footer={footer}
    >
      <div className="flex gap-1" aria-hidden>
        {STEPS.map((s, i) => <span key={s} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-green" : "bg-line"}`} />)}
      </div>
      {children}
    </Screen>
  );
}
