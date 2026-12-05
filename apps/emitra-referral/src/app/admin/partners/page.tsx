"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { UserPlus, Upload, HeartPulse, Store } from "lucide-react";
import { useAdmin, useDues, Staff, PartnerStatusPill } from "@/components/admin";
import { Btn, Chips, Empty, Screen, SearchBox, inr } from "@/components/ui";

type F = "all" | "active" | "overdue" | "suspended" | "pending";

/** Screen 70 – Partner List */
function Inner() {
  const { db, L } = useAdmin();
  const dues = useDues();
  const sp = useSearchParams();
  const [f, setF] = useState<F>((sp.get("f") as F) || "all");
  const [q, setQ] = useState("");
  const due = useMemo(() => new Map(dues.map((d) => [d.p.id, d])), [dues]);
  const list = db.partners
    .filter((p) => f === "all" || (f === "active" && p.status === "active") || (f === "suspended" && (p.status === "suspended" || p.status === "deactivated")) || (f === "pending" && (p.status === "pending_review" || p.status === "needs_info")) || (f === "overdue" && (due.get(p.id)?.overdue.length ?? 0) > 0))
    .filter((p) => !q || `${p.centreName}${p.code}${p.ownerName}${p.ownerMobile}${p.city}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.centreName.localeCompare(b.centreName));
  const n = (x: F) => db.partners.filter((p) => x === "all" || (x === "active" && p.status === "active") || (x === "suspended" && (p.status === "suspended" || p.status === "deactivated")) || (x === "pending" && (p.status === "pending_review" || p.status === "needs_info")) || (x === "overdue" && (due.get(p.id)?.overdue.length ?? 0) > 0)).length;
  return (
    <Screen title={L("Partners", "पार्टनर")} back="/admin/more/" right={<Link href="/admin/partners/new/" aria-label="Add partner" className="rounded-full p-2 hover:bg-white/10"><UserPlus className="size-5" /></Link>}>
      <SearchBox value={q} onChange={setQ} placeholder={L("Search centre, ID, owner, mobile", "केंद्र, आईडी, मालिक, मोबाइल खोजें")} />
      <Chips value={f} onChange={setF} options={(["all", "active", "overdue", "suspended", "pending"] as F[]).map((x) => ({ value: x, label: `${{ all: L("All", "सभी"), active: L("Active", "सक्रिय"), overdue: L("Overdue", "बकाया"), suspended: L("Suspended", "निलंबित"), pending: L("Pending", "लंबित") }[x]} (${n(x)})` }))} />
      {list.length ? (
        <div className="card divide-y divide-line overflow-hidden p-0">
          {list.map((p) => {
            const d = due.get(p.id);
            return (
              <Link key={p.id} href={`/admin/partner/?id=${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas" data-testid={`partner-${p.code}`}>
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{p.centreName}</div><div className="text-xs text-muted">{p.code} · {p.ownerName} · {p.city}</div></div>
                <div className="flex flex-col items-end gap-1"><PartnerStatusPill p={p} />{d && d.total > 0 ? <span className={`text-xs font-semibold ${d.overdue.length ? "text-danger" : "text-muted"}`}>{inr(d.total)} {d.overdue.length ? `· ${d.maxDaysOverdue}d` : ""}</span> : null}</div>
              </Link>
            );
          })}
        </div>
      ) : <Empty icon={Store} title={L("No partners", "कोई पार्टनर नहीं")} />}
      <div className="grid grid-cols-2 gap-2">
        <Btn variant="outline" icon={HeartPulse} href="/admin/partners/health/">{L("Health", "स्वास्थ्य")}</Btn>
        <Btn variant="outline" icon={Upload} href="/admin/partners/import/">{L("Bulk import", "बल्क इम्पोर्ट")}</Btn>
      </div>
    </Screen>
  );
}

export default function Partners() {
  return <Staff p="partners" what="partners"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
