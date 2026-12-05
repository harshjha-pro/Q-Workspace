"use client";

import { Store } from "lucide-react";
import { useAdmin } from "./admin";
import { Empty, Screen, useParam } from "./ui";

export function useAdminPartner() {
  const a = useAdmin();
  const id = useParam("id");
  const p = a.db.partners.find((x) => x.id === id) ?? null;
  return { ...a, p, id: id ?? "" };
}

export function PartnerNotFound() {
  return <Screen title="Partner" back="/admin/partners/"><Empty icon={Store} title="Partner not found" /></Screen>;
}
