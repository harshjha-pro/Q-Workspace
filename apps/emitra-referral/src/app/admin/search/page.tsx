"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileText, Store, Wallet, User, Search as SearchIcon } from "lucide-react";
import { useAdmin } from "@/components/admin";
import { Empty, IconTile, Screen, SearchBox, SectionTitle, inr } from "@/components/ui";
import { StatusPill } from "@/components/partner";

/** Admin global search – referrals, partners, payments (UTR) and staff. */
export default function AdminSearch() {
  const { db, L, can } = useAdmin();
  const [q, setQ] = useState("");
  const s = q.trim().toLowerCase().replace(/\s/g, "");
  const res = useMemo(() => {
    if (s.length < 2) return null;
    const has = (x: string) => x.toLowerCase().replace(/\s/g, "").includes(s);
    return {
      refs: can("referrals") ? db.referrals.filter((r) => has(`${r.id}${r.customer.name}${r.customer.mobile}${r.vehicleNo}`)).slice(0, 20) : [],
      partners: can("partners") ? db.partners.filter((p) => has(`${p.code}${p.centreName}${p.ownerName}${p.ownerMobile}${p.city}`)).slice(0, 10) : [],
      payments: can("settlements") ? db.payments.filter((p) => has(p.utr)).slice(0, 10) : [],
      staff: can("staff") ? db.users.filter((u) => (u.role === "admin_staff" || u.role === "admin_owner") && has(`${u.name}${u.mobile}`)) : [],
    };
  }, [s, db, can]);
  const none = res && !res.refs.length && !res.partners.length && !res.payments.length && !res.staff.length;
  return (
    <Screen title={L("Search", "खोजें")}>
      <SearchBox value={q} onChange={setQ} autoFocus placeholder={L("Referral ID, customer, mobile, vehicle, partner, UTR", "रेफ़रल आईडी, ग्राहक, मोबाइल, वाहन, पार्टनर, UTR")} />
      {!res ? <p className="text-center text-sm text-muted">{L("Type at least 2 characters", "कम से कम 2 अक्षर लिखें")}</p> : null}
      {none ? <Empty icon={SearchIcon} title={L("No results", "कोई परिणाम नहीं")} /> : null}
      {res?.refs.length ? <><SectionTitle>{L("Referrals", "रेफ़रल")} ({res.refs.length})</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{res.refs.map((r) => (
        <Link key={r.id} href={`/admin/referral/?id=${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas" data-testid="search-ref"><IconTile icon={FileText} size="sm" /><div className="min-w-0 flex-1"><div className="text-sm font-semibold">{r.id} · {r.customer.name}</div><div className="truncate text-xs text-muted">{r.vehicleNo} · {r.lines[0].serviceName}</div></div><StatusPill status={r.status} /></Link>
      ))}</div></> : null}
      {res?.partners.length ? <><SectionTitle>{L("Partners", "पार्टनर")}</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{res.partners.map((p) => (
        <Link key={p.id} href={`/admin/partner/?id=${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas"><IconTile icon={Store} tone="green" size="sm" /><div><div className="text-sm font-semibold">{p.centreName}</div><div className="text-xs text-muted">{p.code} · {p.ownerName} · {p.city}</div></div></Link>
      ))}</div></> : null}
      {res?.payments.length ? <><SectionTitle>{L("Payments", "भुगतान")}</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{res.payments.map((p) => (
        <Link key={p.id} href={`/admin/settlements/payment/?id=${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas"><IconTile icon={Wallet} tone="orange" size="sm" /><div className="flex-1"><div className="text-sm font-semibold">UTR {p.utr}</div><div className="text-xs text-muted">{db.partners.find((x) => x.id === p.partnerId)?.centreName} · {p.status}</div></div><b className="text-sm">{inr(p.amount)}</b></Link>
      ))}</div></> : null}
      {res?.staff.length ? <><SectionTitle>{L("Staff", "स्टाफ़")}</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{res.staff.map((u) => (
        <Link key={u.id} href={`/admin/staff/profile/?id=${u.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas"><IconTile icon={User} tone="purple" size="sm" /><div><div className="text-sm font-semibold">{u.name}</div><div className="text-xs text-muted">+91 {u.mobile}</div></div></Link>
      ))}</div></> : null}
    </Screen>
  );
}
