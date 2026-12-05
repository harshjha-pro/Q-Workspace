"use client";

import { useMemo } from "react";
import { usePartner } from "./partner";
import { statementsFor, outstandingFor, runningWeek, type StatementView } from "@/lib/store/selectors";
import type { StatementStatus } from "@/lib/settlement";
import { Pill, useParam, type Tone } from "./ui";
import { useL } from "@/lib/i18n/LanguageProvider";

export function usePartnerMoney() {
  const p = usePartner();
  const all = useMemo(() => statementsFor(p.db, p.partner.id), [p.db, p.partner.id]);
  const out = useMemo(() => outstandingFor(p.db, p.partner.id), [p.db, p.partner.id]);
  const running = useMemo(() => runningWeek(p.db, p.partner.id), [p.db, p.partner.id]);
  return { ...p, all, out, running };
}

/** Statement from ?week=, else the oldest unpaid one when `preferDue`, else the latest. */
export function useStatement(preferDue = false): { s: StatementView | null } & ReturnType<typeof usePartnerMoney> {
  const m = usePartnerMoney();
  const wk = useParam("week");
  const s = (wk ? m.all.find((x) => x.weekKey === wk) : (preferDue && m.all.find((x) => x.status === "generated" && x.net > 0)) || m.all[m.all.length - 1]) ?? null;
  return { ...m, s };
}

const ST: Record<StatementStatus, { tone: Tone; en: string; hi: string }> = {
  generated: { tone: "orange", en: "Due", hi: "देय" },
  paid_by_partner: { tone: "blue", en: "Paid – verifying", hi: "भुगतान – सत्यापन" },
  verified: { tone: "purple", en: "Verified", hi: "सत्यापित" },
  settled: { tone: "green", en: "Settled", hi: "सेटल" },
  carried_forward: { tone: "gray", en: "Carried forward", hi: "आगे बढ़ाया" },
};
export function StatementPill({ s }: { s: StatementView }) {
  const L = useL();
  if (s.overdue) return <Pill tone="red">{L("Overdue", "बकाया")}</Pill>;
  const x = ST[s.status];
  return <Pill tone={x.tone}>{L(x.en, x.hi)}</Pill>;
}
