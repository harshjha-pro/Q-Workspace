import { addDays } from "./week";

/**
 * Document access (Plan v2 §10). Partners can view/upload documents for their
 * own referrals until N days (default 90) after completion; then documents are
 * archived and admin-only. Financial records are never archived.
 */
export type DocAccess = "open" | "archived";

export function partnerDocAccess(
  completedAt: Date | null,
  now: Date,
  accessDays: number,
): { access: DocAccess; archivesAt: Date | null; daysLeft: number | null } {
  if (!completedAt) return { access: "open", archivesAt: null, daysLeft: null };
  const archivesAt = addDays(completedAt, accessDays);
  const daysLeft = Math.ceil((archivesAt.getTime() - now.getTime()) / 86_400_000);
  return { access: now < archivesAt ? "open" : "archived", archivesAt, daysLeft: Math.max(0, daysLeft) };
}
