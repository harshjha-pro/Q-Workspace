import type { Paise } from "./money";
import { addDays, inWeek, type Week } from "./week";

/**
 * Weekly settlement (Plan v2 §8).
 *
 *   net = collected − commission ± reversals + broughtForward
 *
 * Collected and commission are booked into the week in which the referral is
 * COMPLETED (that is when the commission is confirmed). Reversals for
 * cancellations/refunds are booked into the next statement.
 */

export type LedgerEntryType = "collection" | "commission" | "reversal" | "adjustment";

export interface LedgerEntry {
  id: string;
  partnerId: string;
  referralId: string | null;
  type: LedgerEntryType;
  /**
   * Signed effect on what the partner owes the business:
   *  collection  +  (customer money the partner holds)
   *  commission  −  (partner keeps it)
   *  reversal    +  (commission clawed back) or − (refund of collected amount)
   */
  amount: Paise;
  at: Date;
  note?: string;
}

export type StatementStatus =
  | "generated"
  | "paid_by_partner"
  | "verified"
  | "settled"
  | "carried_forward";

export interface WeeklyStatement {
  partnerId: string;
  weekKey: string;
  weekStart: Date;
  weekEnd: Date;
  generatedAt: Date;
  dueAt: Date;
  collected: Paise;
  commission: Paise;
  reversals: Paise;
  adjustments: Paise;
  broughtForward: Paise;
  net: Paise;
  /** Net is below the minimum settlement amount and rolls into next week. */
  carriesForward: boolean;
  entryIds: string[];
}

export function buildStatement(args: {
  partnerId: string;
  week: Week;
  entries: LedgerEntry[];
  broughtForward: Paise;
  minimumSettlement: Paise;
  graceDays: number;
}): WeeklyStatement {
  const { partnerId, week, broughtForward, minimumSettlement, graceDays } = args;
  const mine = args.entries.filter((e) => e.partnerId === partnerId && inWeek(e.at, week));
  const sum = (t: LedgerEntryType) =>
    mine.filter((e) => e.type === t).reduce((s, e) => s + e.amount, 0);

  const collected = sum("collection");
  const commission = -sum("commission"); // shown as a positive figure
  const reversals = sum("reversal");
  const adjustments = sum("adjustment");
  const net = collected - commission + reversals + adjustments + broughtForward;

  // Statement is generated on the Monday the week ends (= week.end).
  const generatedAt = week.end;
  return {
    partnerId,
    weekKey: week.key,
    weekStart: week.start,
    weekEnd: week.end,
    generatedAt,
    dueAt: addDays(generatedAt, graceDays),
    collected,
    commission,
    reversals,
    adjustments,
    broughtForward,
    net,
    // A zero/negative balance never needs a payment; a positive one below the
    // minimum carries forward. With the default minimum of ₹0, only zero rolls.
    carriesForward: net > 0 && net < minimumSettlement,
    entryIds: mine.map((e) => e.id),
  };
}

export function isOverdue(
  s: Pick<WeeklyStatement, "dueAt" | "net" | "carriesForward">,
  status: StatementStatus,
  now: Date,
): boolean {
  if (s.carriesForward || s.net <= 0) return false;
  if (status === "verified" || status === "settled" || status === "carried_forward") return false;
  return now > s.dueAt;
}

/** Overdue age bucket for the dues board / ageing analytics. */
export function ageBucket(dueAt: Date, now: Date): "current" | "1-7" | "8-30" | "30+" {
  const days = Math.floor((now.getTime() - dueAt.getTime()) / 86_400_000);
  if (days <= 0) return "current";
  if (days <= 7) return "1-7";
  if (days <= 30) return "8-30";
  return "30+";
}
