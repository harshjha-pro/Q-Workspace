"use client";

import { useMemo, useState } from "react";
import { History, SearchX, X } from "lucide-react";
import { usePartner, ReferralItem } from "@/components/partner";
import { Empty, Screen, SearchBox, SectionTitle } from "@/components/ui";
import { normaliseVehicleNo } from "@/lib/referral";

/** Screen 12 – Referral Search */
export default function ReferralSearch() {
  const { refs, prefs, act, L, me } = usePartner();
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const v = normaliseVehicleNo(s);
    return refs.filter((r) => r.customer.name.toLowerCase().includes(s) || r.customer.mobile.includes(s.replace(/\D/g, "") || "~") || r.id.toLowerCase().includes(s) || (v.length > 2 && r.vehicleNo.includes(v))).sort((a, b) => b.submittedAt - a.submittedAt).slice(0, 50);
  }, [q, refs]);
  const commit = () => q.trim().length >= 2 && act.addRecentSearch(q.trim());
  return (
    <Screen title={L("Search Referrals", "रेफ़रल खोजें")} back>
      <form onSubmit={(e) => { e.preventDefault(); commit(); }}>
        <SearchBox value={q} onChange={setQ} autoFocus placeholder={L("Customer name, mobile or vehicle no.", "ग्राहक नाम, मोबाइल या वाहन नंबर")} />
      </form>
      {q.trim().length < 2 ? (
        <>
          <SectionTitle>{L("Recent searches", "हाल की खोजें")}</SectionTitle>
          {prefs.recentSearches.length ? (
            <div className="flex flex-wrap gap-2">
              {prefs.recentSearches.map((s) => (
                <button key={s} onClick={() => setQ(s)} className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-sm"><History className="size-3.5 text-muted" />{s}</button>
              ))}
              <button onClick={() => act.setPrefs(me!.id, { recentSearches: [] })} className="flex items-center gap-1 px-2 text-sm text-muted"><X className="size-3.5" />{L("Clear", "साफ़ करें")}</button>
            </div>
          ) : <p className="text-sm text-muted">{L("Search by name, mobile number, vehicle number or referral ID.", "नाम, मोबाइल, वाहन नंबर या रेफ़रल आईडी से खोजें।")}</p>}
        </>
      ) : results.length ? (
        <div className="card divide-y divide-line overflow-hidden p-0" onClick={commit}>
          {results.map((r) => <ReferralItem key={r.id} r={r} />)}
        </div>
      ) : (
        <Empty icon={SearchX} title={L("No referrals found", "कोई रेफ़रल नहीं मिला")} sub={q} />
      )}
    </Screen>
  );
}
