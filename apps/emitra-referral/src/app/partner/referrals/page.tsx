"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, FileX } from "lucide-react";
import { usePartner, ReferralItem, Perm } from "@/components/partner";
import { Btn, Chips, Empty, Screen } from "@/components/ui";
import { filterGroup, type ReferralFilter } from "@/lib/referral";

/** Screen 25 – Referral List */
function Inner() {
  const { refs, L } = usePartner();
  const sp = useSearchParams();
  const [f, setF] = useState<ReferralFilter>((sp.get("f") as ReferralFilter) || "all");
  const [n, setN] = useState(30);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: refs.length };
    for (const r of refs) { const g = filterGroup(r.status); if (g) c[g] = (c[g] ?? 0) + 1; }
    return c;
  }, [refs]);
  const list = useMemo(() => refs.filter((r) => f === "all" || filterGroup(r.status) === f).sort((a, b) => b.submittedAt - a.submittedAt), [refs, f]);
  const opts: { value: ReferralFilter; label: string }[] = [
    { value: "all", label: `${L("All", "सभी")} (${counts.all ?? 0})` },
    { value: "needs_action", label: `${L("Needs Action", "कार्रवाई ज़रूरी")} (${counts.needs_action ?? 0})` },
    { value: "in_progress", label: `${L("In Progress", "प्रगति में")} (${counts.in_progress ?? 0})` },
    { value: "completed", label: `${L("Completed", "पूर्ण")} (${counts.completed ?? 0})` },
    { value: "rejected", label: `${L("Rejected", "अस्वीकृत")} (${counts.rejected ?? 0})` },
  ];
  return (
    <Screen title={L("My Referrals", "मेरे रेफ़रल")}>
      <Link href="/partner/search/" className="flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-3 text-slate-400"><Search className="size-4" />{L("Search by name, mobile or vehicle…", "नाम, मोबाइल या वाहन से खोजें…")}</Link>
      <Chips value={f} onChange={(v) => { setF(v); setN(30); }} options={opts} />
      {list.length ? (
        <div className="card divide-y divide-line overflow-hidden p-0">
          {list.slice(0, n).map((r) => <ReferralItem key={r.id} r={r} />)}
        </div>
      ) : <Empty icon={FileX} title={L("No referrals here", "यहाँ कोई रेफ़रल नहीं")} />}
      {list.length > n ? <Btn variant="outline" block onClick={() => setN(n + 30)}>{L("Load more", "और दिखाएँ")} ({list.length - n})</Btn> : null}
    </Screen>
  );
}

export default function Referrals() {
  return <Perm p="view_referrals" what="view referrals"><Suspense fallback={null}><Inner /></Suspense></Perm>;
}
