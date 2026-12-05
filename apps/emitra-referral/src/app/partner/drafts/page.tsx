"use client";

import { FileClock, Trash2 } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Banner, Btn, Empty, Progress, Screen, ago, toast } from "@/components/ui";
import { draftProgress, draftResumeUrl } from "@/components/wizard";

/** Screen 24 – Saved Drafts */
export default function Drafts() {
  const { db, partner, act, L, svc, svcName } = usePartner();
  const drafts = db.drafts.filter((d) => d.partnerId === partner.id && !d.training).sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <Screen title={L("Saved Drafts", "सहेजे गए ड्राफ़्ट")} back>
      <Banner tone="green">{L("Drafts are saved automatically on this phone, even without internet.", "ड्राफ़्ट इस फ़ोन पर अपने आप सहेजे जाते हैं, इंटरनेट के बिना भी।")}</Banner>
      {!drafts.length ? <Empty icon={FileClock} title={L("No drafts", "कोई ड्राफ़्ट नहीं")} action={<Btn href="/partner/new/">{L("New Referral", "नया रेफ़रल")}</Btn>} /> : null}
      {drafts.map((d) => {
        const p = draftProgress(db, d);
        return (
          <div key={d.id} className="card p-4" data-testid="draft-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold">{d.customer.name || L("Unnamed customer", "बिना नाम ग्राहक")}</div>
                <div className="text-xs text-muted">{d.serviceIds.map((s) => svcName(svc(s))).join(", ") || L("No service selected", "कोई सेवा नहीं चुनी")}</div>
                <div className="text-xs text-muted">{L("Saved", "सहेजा")} {ago(d.updatedAt)}</div>
              </div>
              <button aria-label="Delete draft" onClick={() => { if (confirm(L("Delete this draft?", "यह ड्राफ़्ट हटाएँ?"))) { act.deleteDraft(d.id); toast(L("Draft deleted", "ड्राफ़्ट हटाया गया")); } }} className="rounded-full p-2 text-danger hover:bg-red-50"><Trash2 className="size-4" /></button>
            </div>
            <div className="mt-3 flex items-center gap-2"><Progress value={p.pct} /><span className="text-xs text-muted">{p.pct}%</span></div>
            <div className="mt-1 text-xs text-muted">{L("Next:", "अगला:")} {p.next}</div>
            <Btn className="mt-3" block variant="dark" href={draftResumeUrl(db, d)}>{L("Continue editing", "संपादन जारी रखें")}</Btn>
          </div>
        );
      })}
    </Screen>
  );
}
