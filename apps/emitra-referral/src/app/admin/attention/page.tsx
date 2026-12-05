"use client";

import Link from "next/link";
import { AlertTriangle, Clock, UserCheck, Wallet, FileWarning, Archive, ChevronRight } from "lucide-react";
import { useAdmin, useDues } from "@/components/admin";
import { Empty, IconTile, Screen, SectionTitle, ago, inr } from "@/components/ui";
import { isDelayed } from "@/lib/store/selectors";

/** Screen 59 – Needs Attention */
export default function Attention() {
  const { db, L, can, partnerOf } = useAdmin();
  const dues = useDues();
  const delayed = can("referrals") ? db.referrals.filter((r) => isDelayed(r)).sort((a, b) => a.expectedAt - b.expectedAt) : [];
  const docsToReview = can("documents") ? db.docs.filter((d) => d.status === "uploaded" && db.referrals.find((r) => r.id === d.referralId && (r.status === "submitted" || r.status === "in_progress" || r.status === "needs_action"))) : [];
  const overdue = can("settlements") ? dues.filter((d) => d.overdue.length).sort((a, b) => b.maxDaysOverdue - a.maxDaysOverdue) : [];
  const payments = can("settlements") ? db.payments.filter((p) => p.status === "submitted") : [];
  const approvals = can("partners") ? db.partners.filter((p) => p.status === "pending_review") : [];
  const archive = can("documents") ? db.archiveRequests.filter((a) => a.status === "pending") : [];
  const Item = ({ href, icon, tone, title, sub, right }: { href: string; icon: typeof Clock; tone: "red" | "orange" | "blue" | "green" | "purple"; title: string; sub: string; right?: string }) => (
    <Link href={href} className="flex items-center gap-3 px-4 py-3 hover:bg-canvas"><IconTile icon={icon} tone={tone} size="sm" /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{title}</div><div className="truncate text-xs text-muted">{sub}</div></div>{right ? <span className="text-xs font-semibold">{right}</span> : null}<ChevronRight className="size-4 text-muted" /></Link>
  );
  const total = delayed.length + overdue.length + payments.length + approvals.length + archive.length;
  return (
    <Screen title={L("Needs Attention", "ध्यान दें")} back="/admin/">
      {!total && !docsToReview.length ? <Empty icon={AlertTriangle} title={L("All clear", "सब ठीक है")} /> : null}
      {overdue.length ? <><SectionTitle>{L("Overdue statements", "बकाया स्टेटमेंट")} ({overdue.length})</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{overdue.slice(0, 8).map((d) => <Item key={d.p.id} href={`/admin/partner/?id=${d.p.id}&tab=statements`} icon={AlertTriangle} tone="red" title={d.p.centreName} sub={`${d.maxDaysOverdue} ${L("days overdue", "दिन बकाया")}`} right={inr(d.overdueTotal)} />)}</div></> : null}
      {delayed.length ? <><SectionTitle action={<Link href="/admin/queue/?view=delayed" className="text-xs font-semibold text-blue">{L("Open in queue", "कतार में खोलें")}</Link>}>{L("Delayed referrals", "देरी वाले रेफ़रल")} ({delayed.length})</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{delayed.slice(0, 8).map((r) => <Item key={r.id} href={`/admin/referral/?id=${r.id}`} icon={Clock} tone="orange" title={`${r.id} · ${r.customer.name}`} sub={`${r.lines[0].serviceName} · ${partnerOf(r.partnerId)?.centreName}`} right={`${L("due", "देय")} ${ago(r.expectedAt)}`} />)}</div></> : null}
      {payments.length ? <><SectionTitle>{L("Payments to verify", "सत्यापन हेतु भुगतान")} ({payments.length})</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{payments.map((p) => <Item key={p.id} href={`/admin/settlements/payment/?id=${p.id}`} icon={Wallet} tone="green" title={partnerOf(p.partnerId)?.centreName ?? ""} sub={`UTR ${p.utr} · ${ago(p.submittedAt)}`} right={inr(p.amount)} />)}</div></> : null}
      {approvals.length ? <><SectionTitle>{L("Partner approvals", "पार्टनर अनुमोदन")} ({approvals.length})</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{approvals.map((p) => <Item key={p.id} href={`/admin/partner/?id=${p.id}&tab=kyc`} icon={UserCheck} tone="blue" title={p.centreName} sub={`${p.ownerName} · ${p.city}`} />)}</div></> : null}
      {archive.length ? <><SectionTitle>{L("Archived document requests", "आर्काइव दस्तावेज़ अनुरोध")} ({archive.length})</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{archive.map((a) => <Item key={a.id} href="/admin/archive/requests/" icon={Archive} tone="purple" title={`${a.referralId} · ${partnerOf(a.partnerId)?.centreName}`} sub={a.reason} />)}</div></> : null}
      {docsToReview.length ? <><SectionTitle>{L("Documents awaiting review", "समीक्षा हेतु दस्तावेज़")} ({docsToReview.length})</SectionTitle><div className="card divide-y divide-line overflow-hidden p-0">{docsToReview.slice(0, 8).map((d) => <Item key={d.id} href={`/admin/referral/doc/?id=${d.referralId}&doc=${d.id}`} icon={FileWarning} tone="orange" title={`${d.reqName} · ${d.referralId}`} sub={ago(d.uploadedAt)} />)}</div></> : null}
    </Screen>
  );
}
