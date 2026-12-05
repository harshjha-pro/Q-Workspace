import type { Paise } from "./money";

/**
 * Commission engine (Plan v2 §4).
 *
 * Rate precedence, most specific first:
 *   1. partner + service override
 *   2. partner override
 *   3. service default
 *   4. global default (20%)
 *
 * Commission is ALWAYS computed on the service fee only – government fees never
 * earn commission. The resolved rate is snapshotted ("locked") on the referral
 * at submission time; later rule changes never touch existing referrals.
 */

export type RateSource = "partner_service" | "partner" | "service_default" | "global";

export interface CommissionRule {
  partnerId: string | null;
  serviceId: string | null;
  /** Percent, e.g. 22 for 22%. */
  rate: number;
}

export interface ServiceRateInfo {
  id: string;
  defaultCommissionRate: number | null;
}

export interface ResolvedRate {
  rate: number;
  source: RateSource;
}

export function resolveRate(
  partnerId: string,
  service: ServiceRateInfo,
  rules: CommissionRule[],
  globalRate: number,
): ResolvedRate {
  const ps = rules.find((r) => r.partnerId === partnerId && r.serviceId === service.id);
  if (ps) return { rate: ps.rate, source: "partner_service" };

  const p = rules.find((r) => r.partnerId === partnerId && r.serviceId === null);
  if (p) return { rate: p.rate, source: "partner" };

  if (service.defaultCommissionRate != null) {
    return { rate: service.defaultCommissionRate, source: "service_default" };
  }
  return { rate: globalRate, source: "global" };
}

export function commissionOn(serviceFee: Paise, rate: number): Paise {
  if (rate < 0 || rate > 100) throw new RangeError(`Invalid commission rate ${rate}`);
  return Math.round((serviceFee * rate) / 100);
}

/** One service on a referral, with its financial snapshot frozen at submission. */
export interface ReferralLineSnapshot {
  serviceId: string;
  serviceName: string;
  serviceFee: Paise;
  governmentFee: Paise;
  lockedRate: number;
  rateSource: RateSource;
  commission: Paise;
}

export function snapshotLine(
  partnerId: string,
  service: ServiceRateInfo & { name: string; serviceFee: Paise; governmentFee: Paise },
  rules: CommissionRule[],
  globalRate: number,
): ReferralLineSnapshot {
  const { rate, source } = resolveRate(partnerId, service, rules, globalRate);
  return {
    serviceId: service.id,
    serviceName: service.name,
    serviceFee: service.serviceFee,
    governmentFee: service.governmentFee,
    lockedRate: rate,
    rateSource: source,
    commission: commissionOn(service.serviceFee, rate),
  };
}

export interface ReferralTotals {
  serviceFee: Paise;
  governmentFee: Paise;
  /** What the customer pays the eMitra. */
  collected: Paise;
  /** Kept by the eMitra. */
  commission: Paise;
  /** Owed by the eMitra to the business. */
  toRemit: Paise;
}

export function referralTotals(lines: ReferralLineSnapshot[]): ReferralTotals {
  const serviceFee = lines.reduce((s, l) => s + l.serviceFee, 0);
  const governmentFee = lines.reduce((s, l) => s + l.governmentFee, 0);
  const commission = lines.reduce((s, l) => s + l.commission, 0);
  const collected = serviceFee + governmentFee;
  return { serviceFee, governmentFee, collected, commission, toRemit: collected - commission };
}
