/** Referral lifecycle (Plan v2 §7). */
export type ReferralStatus =
  | "draft"
  | "submitted"
  | "accepted"
  | "rejected"
  | "in_progress"
  | "needs_action" // waiting on partner (document request / correction)
  | "completed"
  | "commission_confirmed"
  | "settled"
  | "cancelled";

const NEXT: Record<ReferralStatus, ReferralStatus[]> = {
  draft: ["submitted"],
  submitted: ["accepted", "rejected", "needs_action"],
  accepted: ["in_progress", "needs_action", "cancelled"],
  rejected: [],
  in_progress: ["needs_action", "completed", "cancelled"],
  needs_action: ["in_progress", "submitted", "cancelled"],
  completed: ["commission_confirmed", "cancelled"],
  commission_confirmed: ["settled", "cancelled"],
  settled: [],
  cancelled: [],
};

export function canTransition(from: ReferralStatus, to: ReferralStatus): boolean {
  return NEXT[from].includes(to);
}

/** Partner-facing filter groups for the referral list (screen 25). */
export type ReferralFilter = "all" | "needs_action" | "in_progress" | "completed" | "rejected";

export function filterGroup(s: ReferralStatus): Exclude<ReferralFilter, "all"> | null {
  switch (s) {
    case "needs_action":
      return "needs_action";
    case "submitted":
    case "accepted":
    case "in_progress":
      return "in_progress";
    case "completed":
    case "commission_confirmed":
    case "settled":
      return "completed";
    case "rejected":
    case "cancelled":
      return "rejected";
    default:
      return null;
  }
}

/** Mask customer details for the public tracking page (screen 34). */
export function maskMobile(m: string): string {
  const d = m.replace(/\D/g, "");
  return d.length < 4 ? "••••" : `••••••${d.slice(-4)}`;
}

export function maskName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => (w.length <= 1 ? w : w[0] + "•".repeat(Math.min(w.length - 1, 4))))
    .join(" ");
}

/** Duplicate check (screen 128): same vehicle + service with an open referral. */
export function normaliseVehicleNo(v: string): string {
  return v.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
