"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Moon, TrendingDown, TrendingUp, ChevronRight } from "lucide-react";
import { useAdmin, useDues, Staff } from "@/components/admin";
import { Card, Chips, Empty, Screen, Stat, inr } from "@/components/ui";
import { DAY } from "@/lib/store/selectors";

/** Screen 79 – Partner Health (inactive, no referrals in 30 days, increasing dues) */
export default function Health() {
  const { db, L } = useAdmin();
  const dues = useDues();
  const [tab, setTab] = useState<"inactive" | "dropping" | "dues">("inactive");
  const now = Date.now();
  const rows = useMemo(() => {
    const active = db.partners.filter((p) => p.status === "active");
    return active.map((p) => {
      const refs = db.referrals.filter((r) => r.partnerId === p.id);
      const last = Math.max(0, ...refs.map((r) => r.submittedAt));
      const cur = refs.filter((r) => r.submittedAt > now - 30 * DAY).length;
      const prev = refs.filter((r) => r.submittedAt <= now - 30 * DAY && r.submittedAt > now - 60 * DAY).length;
      const d = dues.find((x) => x.p.id === p.id);
      const st = d?.statements ?? [];
      const recent = st.slice(-3).map((s) => Math.max(0, s.status === "generated" ? s.net : 0));
      const rising = recent.length === 3 && recent[2] > recent[1] && recent[1] >= recent[0] && recent[2] > 0;
      const loginAt = Math.max(0, ...db.users.filter((u) => u.partnerId === p.id).map((u) => u.lastActiveAt));
      return { p, last, cur, prev, rising, due: d?.total ?? 0, overdueDays: d?.maxDaysOverdue ?? 0, loginAt };
    });
  }, [db, dues, now]);
  const inactive = rows.filter((r) => r.cur === 0).sort((a, b) => a.last - b.last);
  const dropping = rows.filter((r) => r.prev >= 3 && r.cur < r.prev * 0.6);
  const rising = rows.filter((r) => r.rising || r.overdueDays > 7).sort((a, b) => b.due - a.due);
  const list = tab === "inactive" ? inactive : tab === "dropping" ? dropping : rising;
  return (
    <Staff p="partners" what="partner health">
      <Screen title={L("Partner Health", "पार्टनर स्वास्थ्य")} back="/admin/partners/">
        <div className="grid grid-cols-3 gap-2">
          <Stat icon={Moon} tone="gray" label={L("No referrals 30d", "30 दिन से रेफ़रल नहीं")} value={inactive.length} />
          <Stat icon={TrendingDown} tone="orange" label={L("Volume dropping", "घटती संख्या")} value={dropping.length} />
          <Stat icon={TrendingUp} tone="red" label={L("Dues increasing", "बढ़ता बकाया")} value={rising.length} />
        </div>
        <Chips value={tab} onChange={setTab} options={[{ value: "inactive", label: L("Inactive", "निष्क्रिय") }, { value: "dropping", label: L("Dropping", "घटते") }, { value: "dues", label: L("Increasing dues", "बढ़ता बकाया") }]} />
        {list.length ? (
          <div className="card divide-y divide-line overflow-hidden p-0">
            {list.map((r) => (
              <Link key={r.p.id} href={`/admin/partner/?id=${r.p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{r.p.centreName}</div>
                  <div className="text-xs text-muted">
                    {tab === "inactive" ? `${L("Last referral", "अंतिम रेफ़रल")}: ${r.last ? `${Math.floor((now - r.last) / DAY)} ${L("days ago", "दिन पहले")}` : L("never", "कभी नहीं")} · ${L("last login", "अंतिम लॉगिन")} ${r.loginAt ? `${Math.floor((now - r.loginAt) / DAY)}d` : "—"}`
                      : tab === "dropping" ? `${r.prev} → ${r.cur} ${L("referrals (prev 30d → last 30d)", "रेफ़रल (पिछले 30 → इन 30 दिन)")}`
                      : `${inr(r.due)} ${L("outstanding", "बकाया")}${r.overdueDays ? ` · ${r.overdueDays}d ${L("overdue", "बकाया")}` : ""}`}
                  </div>
                </div>
                <ChevronRight className="size-4 text-muted" />
              </Link>
            ))}
          </div>
        ) : <Empty icon={TrendingUp} title={L("Nothing to flag", "कोई चेतावनी नहीं")} />}
        <Card className="text-xs text-muted">{L("Tip: call inactive partners or send an announcement to re-engage them.", "सुझाव: निष्क्रिय पार्टनर को कॉल करें या घोषणा भेजें।")}</Card>
      </Screen>
    </Staff>
  );
}
