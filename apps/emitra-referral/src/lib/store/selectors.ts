import { resolveRate, type CommissionRule, type RateSource } from "../commission";
import { buildStatement, isOverdue, type LedgerEntry, type StatementStatus, type WeeklyStatement } from "../settlement";
import { weekOf, addDays, type Week } from "../week";
import { partnerDocAccess } from "../documents";
import { filterGroup } from "../referral";
import type { DB, Partner, Referral, Rule, Service, StaffPerm, SubPerm, User } from "./types";

export const DAY = 86_400_000;

/* ── Commission rules ─────────────────────────────────────────────────────── */

/** Rules in force at `at`: for every partner/service key, the latest one already effective. */
export function rulesInForce(rules: Rule[], at: number): CommissionRule[] {
  const best = new Map<string, Rule>();
  for (const r of rules) {
    if (r.effectiveFrom > at) continue;
    const k = `${r.partnerId}|${r.serviceId ?? "*"}`;
    const cur = best.get(k);
    if (!cur || r.effectiveFrom > cur.effectiveFrom || (r.effectiveFrom === cur.effectiveFrom && r.createdAt > cur.createdAt)) best.set(k, r);
  }
  return [...best.values()].map((r) => ({ partnerId: r.partnerId, serviceId: r.serviceId, rate: r.rate }));
}

export function rateFor(db: DB, partnerId: string, service: Service, at = Date.now()): { rate: number; source: RateSource } {
  return resolveRate(partnerId, { id: service.id, defaultCommissionRate: service.defaultRate }, rulesInForce(db.rules, at), db.settings.defaultCommissionRate);
}

export const SOURCE_LABEL: Record<RateSource, string> = {
  partner_service: "Partner + service override",
  partner: "Partner override",
  service_default: "Service default",
  global: "Global default",
};

/* ── Permissions ──────────────────────────────────────────────────────────── */

export const isAdminRole = (u?: User | null) => u?.role === "admin_owner" || u?.role === "admin_staff";
export const isPartnerRole = (u?: User | null) => u?.role === "partner_owner" || u?.role === "partner_subuser";

export function staffCan(u: User | null | undefined, p: StaffPerm): boolean {
  if (!u) return false;
  if (u.role === "admin_owner") return true;
  return u.role === "admin_staff" && !!u.staffPerms?.[p];
}

export function partnerCan(u: User | null | undefined, p: SubPerm): boolean {
  if (!u) return false;
  if (u.role === "partner_owner") return true;
  return u.role === "partner_subuser" && !!u.subPerms?.[p];
}

/* ── Ledger & statements ──────────────────────────────────────────────────── */

export function referralTotalsOf(r: Referral) {
  const serviceFee = r.lines.reduce((s, l) => s + l.serviceFee, 0);
  const govtFee = r.lines.reduce((s, l) => s + l.governmentFee, 0);
  const commission = r.lines.reduce((s, l) => s + l.commission, 0);
  return { serviceFee, govtFee, commission, collected: r.amountCollected, toRemit: r.amountCollected - commission };
}

const countsForLedger = (r: Referral) =>
  r.completedAt != null && (r.status === "completed" || r.status === "commission_confirmed" || r.status === "settled" || r.status === "cancelled");

/** Financial entries: collection + commission booked when a referral completes; plus reversals/adjustments. */
export function ledgerFor(db: DB, partnerId: string): LedgerEntry[] {
  const out: LedgerEntry[] = [];
  for (const r of db.referrals) {
    if (r.partnerId !== partnerId || !countsForLedger(r)) continue;
    const t = referralTotalsOf(r);
    const at = new Date(r.completedAt!);
    out.push({ id: `c-${r.id}`, partnerId, referralId: r.id, type: "collection", amount: t.collected, at });
    out.push({ id: `k-${r.id}`, partnerId, referralId: r.id, type: "commission", amount: -t.commission, at });
  }
  for (const a of db.adjustments) {
    if (a.partnerId !== partnerId) continue;
    out.push({ id: a.id, partnerId, referralId: a.referralId ?? null, type: a.type, amount: a.amount, at: new Date(a.at), note: a.reason });
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

export interface StatementView extends WeeklyStatement {
  status: StatementStatus;
  overdue: boolean;
  daysOverdue: number;
  payment?: DB["payments"][number];
  referralCount: number;
}

export function minSettlementFor(db: DB, p?: Partner) {
  return p?.minSettlement ?? db.settings.minimumSettlement;
}

/** All generated (completed-week) statements for a partner, oldest first. */
export function statementsFor(db: DB, partnerId: string, now = Date.now()): StatementView[] {
  const entries = ledgerFor(db, partnerId);
  if (!entries.length) return [];
  const partner = db.partners.find((p) => p.id === partnerId);
  const current = weekOf(new Date(now));
  let w: Week = weekOf(entries[0].at);
  const out: StatementView[] = [];
  let bf = 0;
  while (w.start < current.start) {
    const s = buildStatement({
      partnerId,
      week: w,
      entries,
      broughtForward: bf,
      minimumSettlement: minSettlementFor(db, partner),
      graceDays: db.settings.overdueGraceDays,
    });
    const meta = db.statementMeta[`${partnerId}|${w.key}`];
    const pays = db.payments.filter((p) => p.partnerId === partnerId && p.weekKey === w.key && p.status !== "rejected");
    const payment = pays.sort((a, b) => b.submittedAt - a.submittedAt)[0];
    let status: StatementStatus = "generated";
    const manualCF = !!meta?.carriedForward;
    if (s.carriesForward || manualCF) status = "carried_forward";
    else if (payment?.status === "settled") status = "settled";
    else if (payment?.status === "verified") status = "verified";
    else if (payment?.status === "submitted") status = "paid_by_partner";
    else if (s.net <= 0) status = "settled";
    const overdue = isOverdue(s, status, new Date(now)) && status !== "paid_by_partner";
    const daysOverdue = overdue ? Math.floor((now - s.dueAt.getTime()) / DAY) : 0;
    const referralCount = new Set(s.entryIds.filter((id) => id.startsWith("c-")).map((id) => id.slice(2))).size;
    if (s.entryIds.length || s.broughtForward) out.push({ ...s, status, overdue, daysOverdue, payment, referralCount });
    bf = status === "carried_forward" ? s.net : 0;
    w = weekOf(addDays(w.end, 1));
  }
  return out;
}

/** The running (not yet generated) week for a partner. */
export function runningWeek(db: DB, partnerId: string, now = Date.now()) {
  const week = weekOf(new Date(now));
  const all = statementsFor(db, partnerId, now);
  const last = all[all.length - 1];
  const bf = last?.status === "carried_forward" ? last.net : 0;
  return buildStatement({
    partnerId,
    week,
    entries: ledgerFor(db, partnerId),
    broughtForward: bf,
    minimumSettlement: minSettlementFor(db, db.partners.find((p) => p.id === partnerId)),
    graceDays: db.settings.overdueGraceDays,
  });
}

export const isOpen = (s: StatementView) => s.status === "generated" || s.status === "paid_by_partner";

export function outstandingFor(db: DB, partnerId: string, now = Date.now()) {
  const open = statementsFor(db, partnerId, now).filter((s) => s.status === "generated" || s.status === "paid_by_partner" || s.status === "verified");
  const unpaid = open.filter((s) => s.status === "generated");
  return {
    open,
    unpaid,
    total: open.reduce((t, s) => t + Math.max(0, s.net), 0),
    unpaidTotal: unpaid.reduce((t, s) => t + Math.max(0, s.net), 0),
    overdue: unpaid.filter((s) => s.overdue),
    overdueTotal: unpaid.filter((s) => s.overdue).reduce((t, s) => t + s.net, 0),
    maxDaysOverdue: Math.max(0, ...unpaid.map((s) => s.daysOverdue)),
  };
}

/* ── Documents ────────────────────────────────────────────────────────────── */

export function docAccessOf(db: DB, r: Referral, now = Date.now()) {
  return partnerDocAccess(r.completedAt ? new Date(r.completedAt) : null, new Date(now), db.settings.partnerDocAccessDays);
}

export function docsOf(db: DB, referralId: string) {
  return db.docs.filter((d) => d.referralId === referralId);
}

/** Current (non-replaced) document per requirement, and what is still missing. */
export function checklistOf(db: DB, r: Referral) {
  const docs = docsOf(db, r.id).filter((d) => d.status !== "replaced");
  const reqs = r.lines.flatMap((l) => db.services.find((s) => s.id === l.serviceId)?.docs ?? []);
  const uniq = [...new Map(reqs.map((q) => [q.name, q])).values()];
  return uniq.map((q) => ({ req: q, doc: docs.find((d) => d.reqId === q.id || d.reqName === q.name) }));
}

/* ── Analytics helpers ────────────────────────────────────────────────────── */

export const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  submitted: "New",
  accepted: "Accepted",
  rejected: "Rejected",
  in_progress: "In Progress",
  needs_action: "Needs Action",
  completed: "Completed",
  commission_confirmed: "Completed",
  settled: "Completed",
  cancelled: "Cancelled",
};

export function monthKey(t: number) {
  const d = new Date(t + 330 * 60000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthStats(refs: Referral[], key: string) {
  const inMonth = refs.filter((r) => monthKey(r.submittedAt) === key);
  const completed = refs.filter((r) => r.completedAt && monthKey(r.completedAt) === key && r.status !== "cancelled");
  return {
    referrals: inMonth.length,
    completed: completed.length,
    rejected: inMonth.filter((r) => r.status === "rejected").length,
    fees: inMonth.reduce((s, r) => s + referralTotalsOf(r).serviceFee, 0),
    collected: inMonth.reduce((s, r) => s + r.amountCollected, 0),
    commission: completed.reduce((s, r) => s + referralTotalsOf(r).commission, 0),
  };
}

export function lastMonths(n: number, now = Date.now()) {
  const d = new Date(now + 330 * 60000);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(`${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

export function monthLabel(key: string, style: "short" | "long" = "short") {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-IN", { month: style, year: style === "long" ? "numeric" : undefined, timeZone: "UTC" });
}

export function statusCounts(refs: Referral[]) {
  const c = { in_progress: 0, needs_action: 0, completed: 0, rejected: 0, new: 0 };
  for (const r of refs) {
    if (r.status === "submitted") c.new++;
    const g = filterGroup(r.status);
    if (g === "in_progress" && r.status !== "submitted") c.in_progress++;
    else if (g === "needs_action") c.needs_action++;
    else if (g === "completed") c.completed++;
    else if (g === "rejected") c.rejected++;
  }
  return c;
}

export const isDelayed = (r: Referral, now = Date.now()) =>
  (r.status === "in_progress" || r.status === "accepted" || r.status === "submitted" || r.status === "needs_action") && r.expectedAt < now;

export const isActiveCase = (r: Referral) => ["submitted", "accepted", "in_progress", "needs_action"].includes(r.status);
