"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { List } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Chips, Screen, Select, ago, toast } from "@/components/ui";
import { DAY, isDelayed } from "@/lib/store/selectors";
import type { Referral } from "@/lib/store/types";

/** Screen 62 – Referral Board (Kanban by status or by service stage) */
export default function Board() {
  const { db, act, L, partnerOf } = useAdmin();
  const [mode, setMode] = useState<"status" | "stage">("status");
  const [svcId, setSvcId] = useState(db.services[0]?.id ?? "");
  const svc = db.services.find((s) => s.id === svcId);
  const now = Date.now();
  const cols = useMemo(() => {
    const active = db.referrals.filter((r) => ["submitted", "accepted", "in_progress", "needs_action"].includes(r.status) || (r.completedAt && now - r.completedAt < 7 * DAY && r.status !== "cancelled"));
    if (mode === "status")
      return [
        { key: "new", title: L("New", "नए"), tone: "border-t-blue", items: active.filter((r) => r.status === "submitted") },
        { key: "prog", title: L("In Progress", "प्रगति में"), tone: "border-t-purple", items: active.filter((r) => (r.status === "in_progress" || r.status === "accepted") && !isDelayed(r, now)) },
        { key: "delayed", title: L("Delayed", "देरी"), tone: "border-t-danger", items: active.filter((r) => (r.status === "in_progress" || r.status === "accepted") && isDelayed(r, now)) },
        { key: "docs", title: L("Needs Docs", "दस्तावेज़ चाहिए"), tone: "border-t-warning", items: active.filter((r) => r.status === "needs_action") },
        { key: "done", title: L("Completed (7d)", "पूर्ण (7 दिन)"), tone: "border-t-green", items: active.filter((r) => r.completedAt) },
      ];
    const mine = active.filter((r) => r.lines[0].serviceId === svcId && !r.completedAt);
    return (svc?.stages ?? []).map((s, i) => ({ key: s.id, title: s.name, tone: "border-t-blue", items: mine.filter((r) => r.stageIndex === i) }));
  }, [db.referrals, mode, svcId, svc, now, L]);
  const Card = ({ r }: { r: Referral }) => (
    <div className="rounded-xl border border-line bg-white p-3 shadow-sm">
      <Link href={`/admin/referral/?id=${r.id}`} className="block">
        <div className="flex justify-between text-sm font-semibold"><span>{r.id}</span><span className="text-[11px] font-normal text-muted">{ago(r.submittedAt)}</span></div>
        <div className="truncate text-sm">{r.customer.name}</div>
        <div className="truncate text-xs text-muted">{r.lines[0].serviceName} · {partnerOf(r.partnerId)?.centreName}</div>
      </Link>
      {r.status === "submitted" ? <button className="mt-2 w-full rounded-lg bg-sky py-1.5 text-xs font-semibold text-blue" onClick={() => { act.acceptReferral(r.id); toast(`${r.id} ${L("accepted", "स्वीकृत")}`); }}>{L("Accept", "स्वीकारें")}</button> : null}
    </div>
  );
  return (
    <Staff p="referrals" what="the referral board">
      <Screen title={L("Referral Board", "रेफ़रल बोर्ड")} back="/admin/queue/" right={<Link href="/admin/queue/" aria-label="List view" className="rounded-full p-2 hover:bg-white/10"><List className="size-5" /></Link>}>
        <Chips value={mode} onChange={setMode} options={[{ value: "status", label: L("By status", "स्थिति अनुसार") }, { value: "stage", label: L("By stage", "चरण अनुसार") }]} />
        {mode === "stage" ? <Select aria-label="Service" value={svcId} onChange={(e) => setSvcId(e.target.value)} options={db.services.map((s) => ({ value: s.id, label: s.nameEn }))} /> : null}
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-4">
          {cols.map((c) => (
            <section key={c.key} className={`w-64 shrink-0 snap-start rounded-2xl border-t-4 bg-slate-100 p-2 ${c.tone}`} data-testid={`col-${c.key}`}>
              <h2 className="flex justify-between px-1 pb-2 text-sm font-semibold"><span>{c.title}</span><span className="rounded-full bg-white px-2 text-xs">{c.items.length}</span></h2>
              <div className="max-h-[60vh] space-y-2 overflow-y-auto">{c.items.slice(0, 30).map((r) => <Card key={r.id} r={r} />)}</div>
              {c.items.length > 30 ? <div className="pt-2 text-center text-xs text-muted">+{c.items.length - 30} {L("more", "और")}</div> : null}
            </section>
          ))}
        </div>
      </Screen>
    </Staff>
  );
}
