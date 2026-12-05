import { describe, expect, it } from "vitest";
import { commissionOn, referralTotals, resolveRate, snapshotLine, type CommissionRule } from "./commission";
import { rupees } from "./money";
import { weekOf, previousWeek } from "./week";
import { ageBucket, buildStatement, isOverdue, type LedgerEntry } from "./settlement";
import { partnerDocAccess } from "./documents";
import { canTransition, maskMobile, maskName, normaliseVehicleNo } from "./referral";
import { DEFAULT_SETTINGS } from "./settings";

const rules: CommissionRule[] = [
  { partnerId: "A", serviceId: "transfer", rate: 25 },
  { partnerId: "A", serviceId: null, rate: 22 },
];
const svc = (id: string, def: number | null = null) => ({ id, defaultCommissionRate: def });

describe("commission rate precedence (§4.1)", () => {
  it("partner + service wins", () => {
    expect(resolveRate("A", svc("transfer", 15), rules, 20)).toEqual({ rate: 25, source: "partner_service" });
  });
  it("then partner", () => {
    expect(resolveRate("A", svc("dup-rc", 15), rules, 20)).toEqual({ rate: 22, source: "partner" });
  });
  it("then service default", () => {
    expect(resolveRate("B", svc("dup-rc", 15), rules, 20)).toEqual({ rate: 15, source: "service_default" });
  });
  it("then global 20%", () => {
    expect(resolveRate("B", svc("x"), rules, DEFAULT_SETTINGS.defaultCommissionRate)).toEqual({ rate: 20, source: "global" });
  });
});

describe("commission base and worked example (§4.3)", () => {
  it("₹1,500 = ₹1,000 fee + ₹500 govt → keep ₹200, remit ₹1,300", () => {
    const line = snapshotLine("B", { ...svc("x"), name: "X", serviceFee: rupees(1000), governmentFee: rupees(500) }, [], 20);
    const t = referralTotals([line]);
    expect(t.collected).toBe(rupees(1500));
    expect(t.commission).toBe(rupees(200));
    expect(t.toRemit).toBe(rupees(1300));
  });
  it("never earns commission on government fee", () => {
    const line = snapshotLine("B", { ...svc("x"), name: "X", serviceFee: 0, governmentFee: rupees(900) }, [], 20);
    expect(line.commission).toBe(0);
  });
  it("rejects invalid rates", () => {
    expect(() => commissionOn(100, 120)).toThrow();
  });
  it("locked rate does not change when rules change later", () => {
    const line = snapshotLine("A", { ...svc("transfer"), name: "T", serviceFee: rupees(1000), governmentFee: 0 }, rules, 20);
    rules[0].rate = 40; // admin edits the rule after submission
    expect(line.lockedRate).toBe(25);
    expect(line.commission).toBe(rupees(250));
    rules[0].rate = 25;
  });
});

describe("Monday–Sunday IST weeks (§8.1)", () => {
  it("Sunday 23:30 IST belongs to the week that started Monday", () => {
    // 2026-12-06 is a Sunday. 23:30 IST = 18:00 UTC.
    expect(weekOf(new Date("2026-12-06T18:00:00Z")).key).toBe("2026-11-30");
  });
  it("Monday 00:10 IST starts a new week", () => {
    // 2026-12-07 00:10 IST = 2026-12-06 18:40 UTC
    expect(weekOf(new Date("2026-12-06T18:40:00Z")).key).toBe("2026-12-07");
  });
  it("previous week", () => {
    expect(previousWeek(weekOf(new Date("2026-12-08T06:00:00Z"))).key).toBe("2026-11-30");
  });
});

describe("weekly statement (§8)", () => {
  const week = weekOf(new Date("2026-12-02T06:00:00Z"));
  const at = new Date("2026-12-02T06:00:00Z");
  const entries: LedgerEntry[] = [
    { id: "1", partnerId: "A", referralId: "r1", type: "collection", amount: rupees(1500), at },
    { id: "2", partnerId: "A", referralId: "r1", type: "commission", amount: -rupees(200), at },
    { id: "3", partnerId: "A", referralId: "r0", type: "reversal", amount: rupees(50), at },
    { id: "4", partnerId: "B", referralId: "r9", type: "collection", amount: rupees(999), at },
  ];
  const s = buildStatement({ partnerId: "A", week, entries, broughtForward: rupees(100), minimumSettlement: 0, graceDays: 3 });

  it("net = collected − commission ± reversals + brought forward", () => {
    expect(s.collected).toBe(rupees(1500));
    expect(s.commission).toBe(rupees(200));
    expect(s.net).toBe(rupees(1500 - 200 + 50 + 100));
    expect(s.entryIds).toEqual(["1", "2", "3"]); // partner isolation
  });
  it("generated Monday, due after 3-day grace", () => {
    expect(s.generatedAt.toISOString()).toBe("2026-12-06T18:30:00.000Z"); // Mon 7 Dec 00:00 IST
    expect(s.dueAt.toISOString()).toBe("2026-12-09T18:30:00.000Z");
  });
  it("overdue only after grace and when unpaid", () => {
    expect(isOverdue(s, "generated", new Date("2026-12-09T10:00:00Z"))).toBe(false);
    expect(isOverdue(s, "generated", new Date("2026-12-10T10:00:00Z"))).toBe(true);
    expect(isOverdue(s, "verified", new Date("2026-12-20T10:00:00Z"))).toBe(false);
  });
  it("carries forward below minimum settlement", () => {
    const small = buildStatement({ partnerId: "A", week, entries, broughtForward: 0, minimumSettlement: rupees(5000), graceDays: 3 });
    expect(small.carriesForward).toBe(true);
    expect(isOverdue(small, "generated", new Date("2027-01-01"))).toBe(false);
  });
  it("age buckets", () => {
    const due = new Date("2026-12-01T00:00:00Z");
    expect(ageBucket(due, new Date("2026-11-30T00:00:00Z"))).toBe("current");
    expect(ageBucket(due, new Date("2026-12-05T00:00:00Z"))).toBe("1-7");
    expect(ageBucket(due, new Date("2026-12-20T00:00:00Z"))).toBe("8-30");
    expect(ageBucket(due, new Date("2027-02-20T00:00:00Z"))).toBe("30+");
  });
});

describe("90-day partner document access (§10)", () => {
  const done = new Date("2026-09-01T00:00:00Z");
  it("open before 90 days", () => {
    expect(partnerDocAccess(done, new Date("2026-11-29T00:00:00Z"), 90).access).toBe("open");
  });
  it("archived at 90 days", () => {
    expect(partnerDocAccess(done, new Date("2026-11-30T00:00:00Z"), 90).access).toBe("archived");
  });
  it("open while case not completed", () => {
    expect(partnerDocAccess(null, new Date(), 90).access).toBe("open");
  });
});

describe("referral helpers", () => {
  it("lifecycle transitions", () => {
    expect(canTransition("draft", "submitted")).toBe(true);
    expect(canTransition("rejected", "in_progress")).toBe(false);
  });
  it("masks customer data for public tracking", () => {
    expect(maskMobile("+91 98290 12345")).toBe("••••••2345");
    expect(maskName("Ramesh Kumar")).toBe("R•••• K••••");
  });
  it("normalises vehicle numbers for duplicate check", () => {
    expect(normaliseVehicleNo("rj 14-cd 1234")).toBe("RJ14CD1234");
  });
});
