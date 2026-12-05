"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Layers } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { serviceIcon } from "@/components/partner";
import { Btn, Chips, Empty, IconTile, Pill, Screen, SearchBox, inr } from "@/components/ui";

/** Screen 80 – Service Catalogue Management */
export default function Services() {
  const { db, act, L } = useAdmin();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"all" | "active" | "inactive">("all");
  const list = db.services.filter((s) => (f === "all" || (f === "active") === s.active) && `${s.nameEn}${s.nameHi}${s.category}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Staff p="settings" what="the service catalogue">
      <Screen title={L("Services", "सेवाएँ")} back="/admin/more/" right={<Link href="/admin/service/edit/" aria-label="Add service" className="rounded-full p-2 hover:bg-white/10"><Plus className="size-5" /></Link>}>
        <SearchBox value={q} onChange={setQ} placeholder={L("Search services", "सेवाएँ खोजें")} />
        <Chips value={f} onChange={setF} options={[{ value: "all", label: `${L("All", "सभी")} (${db.services.length})` }, { value: "active", label: L("Active", "सक्रिय") }, { value: "inactive", label: L("Inactive", "निष्क्रिय") }]} />
        {list.length ? (
          <div className="card divide-y divide-line overflow-hidden p-0">
            {list.map((s) => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-3" data-testid={`svc-${s.id}`}>
                <IconTile icon={serviceIcon(s.category)} tone={s.active ? "blue" : "gray"} size="sm" />
                <Link href={`/admin/service/edit/?id=${s.id}`} className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{s.nameEn}</div>
                  <div className="text-xs text-muted">{inr(s.serviceFee)} + {L("govt", "सरकारी")} {inr(s.govtFee)} · {s.turnaround} · {s.stages.length} {L("stages", "चरण")}</div>
                </Link>
                <button onClick={() => act.patchService(s.id, { active: !s.active }, s.active ? "deactivated" : "activated")} aria-label={s.active ? "Deactivate" : "Activate"}>
                  <Pill tone={s.active ? "green" : "gray"}>{s.active ? L("Active", "सक्रिय") : L("Inactive", "निष्क्रिय")}</Pill>
                </button>
              </div>
            ))}
          </div>
        ) : <Empty icon={Layers} title={L("No services", "कोई सेवा नहीं")} />}
        <Btn block icon={Plus} href="/admin/service/edit/">{L("Add service", "सेवा जोड़ें")}</Btn>
        <p className="text-center text-xs text-muted">{L("Deactivated services are hidden from partners; existing referrals are not affected.", "निष्क्रिय सेवाएँ पार्टनर से छिपी रहती हैं; मौजूदा रेफ़रल प्रभावित नहीं होते।")}</p>
      </Screen>
    </Staff>
  );
}
