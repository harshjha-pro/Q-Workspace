"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckSquare, LayoutGrid, Bookmark, Inbox } from "lucide-react";
import { useAdmin, Staff, VIEWS, AdminRefRow, type QueueView } from "@/components/admin";
import { Btn, Chips, Empty, Screen, SearchBox, Select } from "@/components/ui";

/** Screen 60 – Admin Referral Queue */
function Inner() {
  const { db, me, L } = useAdmin();
  const sp = useSearchParams();
  const router = useRouter();
  const view = (sp.get("view") as QueueView) || "all";
  const [q, setQ] = useState("");
  const [svc, setSvc] = useState("");
  const [partner, setPartner] = useState("");
  const [n, setN] = useState(40);
  const now = Date.now();
  const v = VIEWS.find((x) => x.id === view) ?? VIEWS[0];
  const list = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/\s/g, "");
    return db.referrals
      .filter((r) => v.test(r, me, now))
      .filter((r) => !svc || r.lines.some((l) => l.serviceId === svc))
      .filter((r) => !partner || r.partnerId === partner)
      .filter((r) => !s || `${r.id}${r.customer.name}${r.customer.mobile}${r.vehicleNo}`.toLowerCase().replace(/\s/g, "").includes(s))
      .sort((a, b) => b.submittedAt - a.submittedAt);
  }, [db.referrals, v, me, now, q, svc, partner]);
  const count = (id: QueueView) => db.referrals.filter((r) => VIEWS.find((x) => x.id === id)!.test(r, me, now)).length;
  return (
    <Screen title={L("Referral Queue", "रेफ़रल कतार")}
      right={<div className="flex"><Link href="/admin/board/" aria-label="Board view" className="rounded-full p-2 hover:bg-white/10"><LayoutGrid className="size-5" /></Link><Link href="/admin/queue/views/" aria-label="Saved views" className="rounded-full p-2 hover:bg-white/10"><Bookmark className="size-5" /></Link></div>}>
      <SearchBox value={q} onChange={setQ} placeholder={L("Search ID, name, mobile, vehicle", "आईडी, नाम, मोबाइल, वाहन खोजें")} />
      <Chips value={view} onChange={(x) => router.replace(`/admin/queue/?view=${x}`)} options={["all", "new", "needs_docs", "delayed", "mine", "in_progress", "completed", "rejected"].map((id) => { const vv = VIEWS.find((x) => x.id === id)!; return { value: id as QueueView, label: `${L(vv.en, vv.hi)} (${count(vv.id)})` }; })} />
      <div className="grid grid-cols-2 gap-2">
        <Select aria-label="Service" value={svc} onChange={(e) => setSvc(e.target.value)} options={[{ value: "", label: L("All services", "सभी सेवाएँ") }, ...db.services.map((s) => ({ value: s.id, label: s.nameEn }))]} />
        <Select aria-label="Partner" value={partner} onChange={(e) => setPartner(e.target.value)} options={[{ value: "", label: L("All partners", "सभी पार्टनर") }, ...db.partners.map((p) => ({ value: p.id, label: p.centreName }))]} />
      </div>
      <div className="flex items-center justify-between text-sm text-muted"><span data-testid="queue-count">{list.length} {L("referrals", "रेफ़रल")}</span><Btn variant="ghost" className="min-h-8 px-2 text-sm" icon={CheckSquare} href={`/admin/queue/bulk/?view=${view}`}>{L("Select", "चुनें")}</Btn></div>
      {list.length ? <div className="card divide-y divide-line overflow-hidden p-0">{list.slice(0, n).map((r) => <AdminRefRow key={r.id} r={r} />)}</div> : <Empty icon={Inbox} title={L("No referrals in this view", "इस दृश्य में कोई रेफ़रल नहीं")} />}
      {list.length > n ? <Btn variant="outline" block onClick={() => setN(n + 40)}>{L("Load more", "और दिखाएँ")} ({list.length - n})</Btn> : null}
    </Screen>
  );
}

export default function Queue() {
  return <Staff p="referrals" what="the referral queue"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
