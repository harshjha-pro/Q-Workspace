"use client";

import { Layers } from "lucide-react";
import { useAdmin } from "./admin";
import { Empty, Screen, useParam } from "./ui";

export function useAdminService() {
  const a = useAdmin();
  const id = useParam("id");
  const s = a.db.services.find((x) => x.id === id) ?? null;
  return { ...a, s, id: id ?? "" };
}

export function ServiceNotFound() {
  return <Screen title="Service" back="/admin/services/"><Empty icon={Layers} title="Service not found" /></Screen>;
}
