/** Business-rule defaults from Plan v2 §2 and §8.2. Admin-configurable at runtime. */
export interface GlobalSettings {
  /** Global default commission rate, percent of service fee. */
  defaultCommissionRate: number;
  /** Minimum net amount (paise) before a statement must be paid; below it, carry forward. */
  minimumSettlement: number;
  /** Days after statement generation before it is flagged overdue. */
  overdueGraceDays: number;
  /** Days after case completion that partners can still see documents. */
  partnerDocAccessDays: number;
  /** Days archived documents are retained before deletion (null = until admin deletes). */
  archiveRetentionDays: number | null;
  /** Optionally block new referrals from partners with overdue dues. */
  pauseReferralsWhenOverdue: boolean;
}

export const DEFAULT_SETTINGS: GlobalSettings = {
  defaultCommissionRate: 20,
  minimumSettlement: 0,
  overdueGraceDays: 3,
  partnerDocAccessDays: 90,
  archiveRetentionDays: null,
  pauseReferralsWhenOverdue: false,
};
