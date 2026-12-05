"use client";

import Link from "next/link";
import { Wifi, WifiOff, RefreshCw, FileText, CheckCircle2, CloudUpload, Smartphone } from "lucide-react";
import { usePartner } from "@/components/partner";
import { useOnline } from "@/components/shell";
import { draftProgress, draftResumeUrl } from "@/components/wizard";
import { Banner, Btn, Card, Empty, Progress, SectionTitle, Screen, ago, fmtSize, toast } from "@/components/ui";

/** Screen 56 – Offline & Outbox */
export default function Outbox() {
  const { db, partner, act, L } = usePartner();
  const online = useOnline();
  const drafts = db.drafts.filter((d) => d.partnerId === partner.id && !d.training).sort((a, b) => b.updatedAt - a.updatedAt);
  const pending = drafts.flatMap((d) => d.docs.filter((x) => x.state !== "uploaded").map((x) => ({ d, x })));
  const failed = pending.filter((p) => p.x.state === "failed");
  const retryAll = () => {
    for (const p of pending) act.updateDraft(p.d.id, (dr) => { const doc = dr.docs.find((y) => y.id === p.x.id); if (doc) { if (doc.state === "failed") doc.progress = 0; doc.state = "saved"; } });
    toast(online ? L("Syncing now…", "सिंक हो रहा है…") : L("Will sync when internet is back", "इंटरनेट आने पर सिंक होगा"));
  };
  return (
    <Screen title={L("Offline & Outbox", "ऑफ़लाइन और आउटबॉक्स")} back>
      <Card className={`flex items-center gap-3 ${online ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
        {online ? <Wifi className="size-6 text-green" /> : <WifiOff className="size-6 text-warning" />}
        <div className="flex-1"><div className="font-semibold" data-testid="conn-status">{online ? L("Online", "ऑनलाइन") : L("Offline", "ऑफ़लाइन")}</div>
          <div className="text-xs text-muted">{online ? L("Everything syncs automatically.", "सब कुछ अपने आप सिंक होता है।") : L("Work is saved on this phone and will upload when you reconnect.", "काम इस फ़ोन पर सहेजा है और कनेक्ट होने पर अपलोड होगा।")}</div></div>
      </Card>
      <SectionTitle action={pending.length ? <Btn variant="ghost" icon={RefreshCw} className="min-h-8 px-2 text-sm" onClick={retryAll}>{L("Retry sync", "फिर से सिंक करें")}</Btn> : undefined}>
        {L("Pending uploads", "बाकी अपलोड")} ({pending.length})
      </SectionTitle>
      {pending.length ? (
        <div className="card divide-y divide-line overflow-hidden p-0">
          {pending.map(({ d, x }) => (
            <div key={x.id} className="px-4 py-3">
              <div className="flex items-center gap-2 text-sm">
                {x.state === "waiting" ? <Smartphone className="size-4 text-warning" /> : <CloudUpload className="size-4 text-blue" />}
                <span className="min-w-0 flex-1 truncate">{x.reqName} · {d.customer.name || L("Unnamed draft", "बिना नाम ड्राफ़्ट")}</span>
                <span className="text-xs text-muted">{fmtSize(x.size)}</span>
              </div>
              <div className="mt-1.5"><Progress value={x.progress} tone={x.state === "failed" ? "orange" : "blue"} /></div>
              <div className="mt-1 text-xs text-muted">{x.state === "waiting" ? L("Saved on phone – waiting for internet", "फ़ोन पर सहेजा – इंटरनेट का इंतज़ार") : x.state === "failed" ? L("Failed – tap Retry sync", "विफल – फिर से सिंक करें") : `${x.progress}%`}</div>
            </div>
          ))}
        </div>
      ) : <Card className="flex items-center gap-2 text-sm text-muted"><CheckCircle2 className="size-5 text-green" />{L("All documents are uploaded.", "सभी दस्तावेज़ अपलोड हो गए हैं।")}</Card>}
      {failed.length ? <Banner tone="red">{failed.length} {L("upload(s) failed", "अपलोड विफल")}</Banner> : null}
      <SectionTitle action={<Link href="/partner/drafts/" className="text-sm font-semibold text-blue">{L("All drafts", "सभी ड्राफ़्ट")}</Link>}>{L("Saved drafts", "सहेजे गए ड्राफ़्ट")} ({drafts.length})</SectionTitle>
      {drafts.length ? (
        <div className="card divide-y divide-line overflow-hidden p-0">
          {drafts.slice(0, 5).map((d) => {
            const p = draftProgress(db, d);
            return (
              <Link key={d.id} href={draftResumeUrl(db, d)} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas">
                <FileText className="size-5 text-blue" />
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{d.customer.name || L("New referral", "नया रेफ़रल")}</div><div className="text-xs text-muted">{p.pct}% · {L("saved", "सहेजा")} {ago(d.updatedAt)}</div></div>
              </Link>
            );
          })}
        </div>
      ) : <Empty icon={FileText} title={L("No drafts", "कोई ड्राफ़्ट नहीं")} />}
    </Screen>
  );
}
