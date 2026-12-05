"use client";

import { useMemo, useState } from "react";
import { usePartner, Perm } from "@/components/partner";
import { HistoryNav } from "@/components/history";
import { Donut, SERIES } from "@/components/charts";
import { Card, Chips, Screen, Row, List } from "@/components/ui";
import { DAY, statusCounts } from "@/lib/store/selectors";

/** Screen 47 – Referral Status Analytics */
function Inner() {
  const { refs, L } = usePartner();
  const [p, setP] = useState<"30" | "90" | "365">("30");
  const c = useMemo(() => statusCounts(refs.filter((r) => r.submittedAt >= Date.now() - Number(p) * DAY)), [refs, p]);
  const total = c.in_progress + c.new + c.needs_action + c.completed + c.rejected;
  const segs = [
    { label: L("In progress", "प्रगति में"), value: c.in_progress + c.new, color: SERIES[0], f: "in_progress" },
    { label: L("Completed", "पूर्ण"), value: c.completed, color: SERIES[1], f: "completed" },
    { label: L("Needs action", "कार्रवाई ज़रूरी"), value: c.needs_action, color: SERIES[2], f: "needs_action" },
    { label: L("Rejected", "अस्वीकृत"), value: c.rejected, color: SERIES[3], f: "rejected" },
  ];
  return (
    <Screen title={L("Referral Status", "रेफ़रल स्थिति")} back="/partner/money/">
      <HistoryNav />
      <Chips value={p} onChange={setP} options={[{ value: "30", label: L("30 days", "30 दिन") }, { value: "90", label: L("90 days", "90 दिन") }, { value: "365", label: L("1 year", "1 वर्ष") }]} />
      <Card><Donut title="Referrals by status" segments={segs} centre={total} sub={L("total", "कुल")} /></Card>
      <Card className="text-sm">
        {L("Completion rate", "पूर्णता दर")}: <b>{total ? Math.round((c.completed / total) * 100) : 0}%</b> · {L("Rejection rate", "अस्वीकृति दर")}: <b>{total ? Math.round((c.rejected / total) * 100) : 0}%</b>
      </Card>
      <List>
        {segs.map((s) => <Row key={s.f} href={`/partner/referrals/?f=${s.f}`} title={s.label} right={<b>{s.value}</b>} />)}
      </List>
    </Screen>
  );
}

export default function Status() {
  return <Perm p="view_analytics" what="business history"><Inner /></Perm>;
}
