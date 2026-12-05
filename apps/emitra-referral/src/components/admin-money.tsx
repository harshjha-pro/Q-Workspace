"use client";

import { useMemo } from "react";
import { useAdmin } from "./admin";
import { statementsFor } from "@/lib/store/selectors";
import { useParam } from "./ui";

/** Partner statement chosen by ?p=&week= (latest if week omitted). */
export function useAdminStatement() {
  const a = useAdmin();
  const pid = useParam("p");
  const wk = useParam("week");
  const p = a.db.partners.find((x) => x.id === pid) ?? null;
  const all = useMemo(() => (p ? statementsFor(a.db, p.id) : []), [a.db, p]);
  const s = (wk ? all.find((x) => x.weekKey === wk) : all[all.length - 1]) ?? null;
  return { ...a, p, all, s };
}

/** Payment chosen by ?id= with its partner and statement. */
export function useAdminPayment() {
  const a = useAdmin();
  const id = useParam("id");
  const pay = a.db.payments.find((x) => x.id === id) ?? null;
  const p = pay ? a.db.partners.find((x) => x.id === pay.partnerId) ?? null : null;
  const s = useMemo(() => (pay ? statementsFor(a.db, pay.partnerId).find((x) => x.weekKey === pay.weekKey) ?? null : null), [a.db, pay]);
  return { ...a, pay, p, s };
}
