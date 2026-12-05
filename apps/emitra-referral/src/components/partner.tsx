"use client";

import Link from "next/link";
import { useEffect, useMemo, type ReactNode } from "react";
import { Car, IdCard, FileText } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL } from "@/lib/i18n/LanguageProvider";
import { partnerCan, referralTotalsOf, isDelayed } from "@/lib/store/selectors";
import type { Referral, SubPerm, Service } from "@/lib/store/types";
import type { ReferralStatus } from "@/lib/referral";
import { NoAccess, Pill, ago, type Tone } from "./ui";
import { useOnline } from "./shell";

/** Data scoped to the signed-in partner's centre only. */
export function usePartner() {
  const s = useStore();
  const L = useL();
  const partnerId = s.me?.partnerId ?? "";
  const refs = useMemo(() => s.db.referrals.filter((r) => r.partnerId === partnerId), [s.db.referrals, partnerId]);
  const svc = (id: string) => s.db.services.find((x) => x.id === id);
  const svcName = (x: Service | undefined) => (x ? L(x.nameEn, x.nameHi) : "");
  return { ...s, partnerId, partner: s.partner!, refs, L, svc, svcName, can: (p: SubPerm) => partnerCan(s.me, p) };
}

export function Perm({ p, children, what }: { p: SubPerm; children: ReactNode; what: string }) {
  const { me } = useStore();
  if (!partnerCan(me, p)) return <NoAccess what={what} />;
  return <>{children}</>;
}

const STATUS: Record<ReferralStatus, { tone: Tone; en: string; hi: string }> = {
  draft: { tone: "gray", en: "Draft", hi: "ड्राफ़्ट" },
  submitted: { tone: "blue", en: "Submitted", hi: "जमा" },
  accepted: { tone: "blue", en: "Accepted", hi: "स्वीकृत" },
  in_progress: { tone: "blue", en: "In Progress", hi: "प्रगति में" },
  needs_action: { tone: "orange", en: "Needs Action", hi: "कार्रवाई ज़रूरी" },
  completed: { tone: "green", en: "Completed", hi: "पूर्ण" },
  commission_confirmed: { tone: "green", en: "Completed", hi: "पूर्ण" },
  settled: { tone: "green", en: "Settled", hi: "सेटल" },
  rejected: { tone: "red", en: "Rejected", hi: "अस्वीकृत" },
  cancelled: { tone: "gray", en: "Cancelled", hi: "रद्द" },
};

export function StatusPill({ status, delayed }: { status: ReferralStatus; delayed?: boolean }) {
  const L = useL();
  if (delayed) return <Pill tone="orange">{L("Delayed", "देरी")}</Pill>;
  const s = STATUS[status];
  return <Pill tone={s.tone}>{L(s.en, s.hi)}</Pill>;
}

export function serviceIcon(cat?: string) {
  return cat === "DL" ? IdCard : cat === "RC" ? Car : FileText;
}

export function ReferralItem({ r, href }: { r: Referral; href?: string }) {
  const { db } = useStore();
  const L = useL();
  const s = db.services.find((x) => x.id === r.lines[0].serviceId);
  return (
    <Link href={href ?? `/partner/referral/?id=${r.id}`} className="block px-4 py-3 hover:bg-canvas" data-testid={`ref-${r.id}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-ink">{r.id}</div>
          <div className="text-sm text-ink">{r.customer.name}</div>
          <div className="truncate text-xs text-muted">{s ? L(s.nameEn, s.nameHi) : r.lines[0].serviceName}{r.lines.length > 1 ? ` +${r.lines.length - 1}` : ""} · {r.vehicleNo}</div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <StatusPill status={r.status} delayed={isDelayed(r) && r.status === "in_progress"} />
          <span className="text-[11px] text-muted">{ago(r.submittedAt)}</span>
        </div>
      </div>
    </Link>
  );
}

export function money(r: Referral) {
  return referralTotalsOf(r);
}

/**
 * Background uploader for draft documents: simulates per-file progress when
 * online, parks files as "waiting" when offline and resumes on reconnect.
 */
export function UploadWorker() {
  const { db, me, act } = useStore();
  const online = useOnline();
  const pending = db.drafts
    .filter((d) => d.partnerId === me?.partnerId)
    .flatMap((d) => d.docs.filter((x) => x.state !== "uploaded" && x.state !== "failed").map((x) => ({ d: d.id, x })));
  const key = pending.map((p) => `${p.x.id}:${p.x.state}:${p.x.progress}`).join("|");
  useEffect(() => {
    if (!pending.length) return;
    const t = setTimeout(() => {
      for (const { d, x } of pending.slice(0, 2)) {
        act.updateDraft(d, (dr) => {
          const doc = dr.docs.find((y) => y.id === x.id);
          if (!doc) return;
          if (!online) {
            doc.state = "waiting";
            return;
          }
          doc.state = "uploading";
          doc.progress = Math.min(100, doc.progress + 12 + Math.round((200_000 / Math.max(doc.size, 50_000)) * 8));
          if (doc.progress >= 100) doc.state = "uploaded";
        });
      }
    }, 260);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, online]);
  return null;
}
