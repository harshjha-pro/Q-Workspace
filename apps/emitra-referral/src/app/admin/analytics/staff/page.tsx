"use client";

import Link from "next/link";
import { Staff } from "@/components/admin";
import { useAnalytics, FilterBar, AnalyticsNav } from "@/components/analytics";
import { BarChart, DataTable } from "@/components/charts";
import { Card, Screen } from "@/components/ui";
import { isActiveCase, isDelayed } from "@/lib/store/selectors";

/** Screen 109 – Staff Workload Analytics (assigned, completed, pending per staff) */
export default function StaffWorkload() {
  const { refs, staff, L } = useAnalytics();
  const rows = staff.map((u) => {
    const mine = refs.filter((r) => r.assignedTo === u.id);
    return { u, assigned: mine.length, completed: mine.filter((r) => r.completedAt).length, pending: mine.filter((r) => isActiveCase(r)).length, delayed: mine.filter((r) => isDelayed(r)).length };
  }).filter((r) => r.assigned);
  const unassigned = refs.filter((r) => !r.assignedTo && isActiveCase(r)).length;
  return (
    <Staff p="analytics" what="analytics">
      <Screen title={L("Staff Workload", "स्टाफ़ कार्यभार")} back="/admin/analytics/">
        <AnalyticsNav active="/admin/analytics/staff/" />
        <FilterBar />
        <Card>
          <BarChart title="Cases per staff member" labels={rows.map((r) => r.u.name.split(" ")[0])} series={[{ name: L("Assigned", "असाइन"), values: rows.map((r) => r.assigned) }, { name: L("Completed", "पूर्ण"), values: rows.map((r) => r.completed) }, { name: L("Pending", "लंबित"), values: rows.map((r) => r.pending) }]} />
          <DataTable head={["Staff", "Assigned", "Completed", "Pending", "Delayed"]} rows={rows.map((r) => [r.u.name, r.assigned, r.completed, r.pending, r.delayed])} />
        </Card>
        <div className="card divide-y divide-line overflow-hidden p-0">
          {rows.map((r) => (
            <Link key={r.u.id} href={`/admin/staff/profile/?id=${r.u.id}`} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-canvas">
              <span className="font-semibold">{r.u.name}</span>
              <span className="text-xs text-muted">{r.pending} {L("pending", "लंबित")} · {r.delayed} {L("delayed", "देरी")}</span>
            </Link>
          ))}
        </div>
        {unassigned ? <Link href="/admin/queue/?view=unassigned" className="block text-center text-sm font-semibold text-blue">{unassigned} {L("open cases are unassigned", "खुले मामले असाइन नहीं")} ›</Link> : null}
      </Screen>
    </Staff>
  );
}
