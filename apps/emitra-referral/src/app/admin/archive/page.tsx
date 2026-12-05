"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Archive, Lock, History, Settings, Inbox } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Btn, Empty, Screen, SearchBox, Select, fmtDate } from "@/components/ui";
import { docAccessOf } from "@/lib/store/selectors";

/** Screen 117 – Document Archive (archived customer documents, search, filters) */
export default function ArchiveList() {
  const { db, L, partnerOf } = useAdmin();
  const [q, setQ] = useState("");
  const [partner, setPartner] = useState("");
  const [svc, setSvc] = useState("");
  const archived = useMemo(() => db.referrals.filter((r) => r.docsPurged || docAccessOf(db, r).access === "archived"), [db]);
  const list = archived
    .filter((r) => (!partner || r.partnerId === partner) && (!svc || r.lines.some((l) => l.serviceId === svc)))
    .filter((r) => !q || `${r.id}${r.customer.name}${r.customer.mobile}${r.vehicleNo}`.toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")))
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const pending = db.archiveRequests.filter((a) => a.status === "pending").length;
  return (
    <Staff p="documents" what="the document archive">
      <Screen title={L("Document Archive", "दस्तावेज़ आर्काइव")} back="/admin/more/">
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs text-muted"><Lock className="size-3.5" />{L(`Admin-only. Partners lose access ${db.settings.partnerDocAccessDays} days after completion. Opening requires a reason and is logged.`, `केवल एडमिन। पूर्ण होने के ${db.settings.partnerDocAccessDays} दिन बाद पार्टनर की पहुँच समाप्त। खोलने के लिए कारण ज़रूरी और लॉग होता है।`)}</div>
        <div className="grid grid-cols-3 gap-2">
          <Btn variant="outline" className="min-h-10 px-2 text-xs" icon={Inbox} href="/admin/archive/requests/">{L("Requests", "अनुरोध")}{pending ? ` (${pending})` : ""}</Btn>
          <Btn variant="outline" className="min-h-10 px-2 text-xs" icon={History} href="/admin/archive/access/">{L("Access log", "एक्सेस लॉग")}</Btn>
          <Btn variant="outline" className="min-h-10 px-2 text-xs" icon={Settings} href="/admin/archive/retention/">{L("Retention", "अवधि")}</Btn>
        </div>
        <SearchBox value={q} onChange={setQ} placeholder={L("Referral ID, customer, mobile, vehicle", "रेफ़रल आईडी, ग्राहक, मोबाइल, वाहन")} />
        <div className="grid grid-cols-2 gap-2">
          <Select aria-label="Partner" value={partner} onChange={(e) => setPartner(e.target.value)} options={[{ value: "", label: L("All partners", "सभी पार्टनर") }, ...db.partners.map((p) => ({ value: p.id, label: p.centreName }))]} />
          <Select aria-label="Service" value={svc} onChange={(e) => setSvc(e.target.value)} options={[{ value: "", label: L("All services", "सभी सेवाएँ") }, ...db.services.map((s) => ({ value: s.id, label: s.nameEn }))]} />
        </div>
        <div className="text-sm text-muted" data-testid="archive-count">{list.length} {L("archived referrals", "संग्रहीत रेफ़रल")}</div>
        {list.length ? (
          <div className="card divide-y divide-line overflow-hidden p-0">
            {list.slice(0, 60).map((r) => (
              <Link key={r.id} href={`/admin/archive/view/?id=${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas" data-testid="archive-row">
                <Archive className="size-5 text-muted" />
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{r.id} · {r.customer.name}</div><div className="truncate text-xs text-muted">{r.lines[0].serviceName} · {partnerOf(r.partnerId)?.centreName}</div></div>
                <div className="text-right text-[11px] text-muted">{r.docsPurged ? L("Deleted", "हटाए गए") : `${L("Archived", "संग्रहीत")} ${fmtDate(docAccessOf(db, r).archivesAt!)}`}</div>
              </Link>
            ))}
          </div>
        ) : <Empty icon={Archive} title={L("No archived documents", "कोई संग्रहीत दस्तावेज़ नहीं")} />}
      </Screen>
    </Staff>
  );
}
