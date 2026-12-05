"use client";

import Link from "next/link";
import { useState } from "react";
import { useAdmin, Staff } from "@/components/admin";
import { Screen, SearchBox } from "@/components/ui";
import { rateFor } from "@/lib/store/selectors";

/** Screen 83 – Commission Matrix (partners × services, inherited vs custom) */
export default function Matrix() {
  const { db, L } = useAdmin();
  const [q, setQ] = useState("");
  const partners = db.partners.filter((p) => p.status === "active" || p.status === "suspended").filter((p) => `${p.centreName}${p.code}`.toLowerCase().includes(q.toLowerCase()));
  const services = db.services.filter((s) => s.active);
  const now = Date.now();
  const cls = { partner_service: "bg-emerald-100 font-bold text-success", partner: "bg-violet-100 font-bold text-purple", service_default: "bg-sky text-blue", global: "text-muted" } as const;
  return (
    <Staff p="settings" what="the commission matrix">
      <Screen title={L("Commission Matrix", "कमीशन मैट्रिक्स")} back="/admin/commission/">
        <SearchBox value={q} onChange={setQ} placeholder={L("Filter partners", "पार्टनर फ़िल्टर करें")} />
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
          <li><span className={`rounded px-1.5 ${cls.partner_service}`}>20</span> {L("Partner + service", "पार्टनर + सेवा")}</li>
          <li><span className={`rounded px-1.5 ${cls.partner}`}>20</span> {L("Partner", "पार्टनर")}</li>
          <li><span className={`rounded px-1.5 ${cls.service_default}`}>20</span> {L("Service default", "सेवा डिफ़ॉल्ट")}</li>
          <li><span className={`rounded px-1.5 ${cls.global}`}>20</span> {L("Global", "वैश्विक")}</li>
        </ul>
        <div className="card overflow-auto p-0" style={{ maxHeight: "65vh" }}>
          <table className="text-xs">
            <thead className="sticky top-0 z-10 bg-white">
              <tr>
                <th className="sticky left-0 z-20 min-w-36 border-b border-r border-line bg-white p-2 text-left">{L("Partner", "पार्टनर")}</th>
                {services.map((s) => <th key={s.id} className="min-w-20 border-b border-line p-2 text-left font-semibold">{s.nameEn}</th>)}
              </tr>
            </thead>
            <tbody>
              {partners.map((p) => (
                <tr key={p.id}>
                  <th className="sticky left-0 border-b border-r border-line bg-white p-2 text-left font-medium"><Link href={`/admin/commission/edit/?p=${p.id}`} className="text-blue">{p.centreName}</Link></th>
                  {services.map((s) => {
                    const r = rateFor(db, p.id, s, now);
                    return (
                      <td key={s.id} className="border-b border-line p-1 text-center">
                        <Link href={`/admin/commission/edit/?p=${p.id}&s=${s.id}`} className={`block rounded px-1.5 py-1 ${cls[r.source]}`} title={r.source} data-testid={`cell-${p.id}-${s.id}`}>{r.rate}%</Link>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-center text-xs text-muted">{L("Tap a cell to edit; tap a partner name to set a partner-wide rate.", "बदलने के लिए सेल दबाएँ; पार्टनर-स्तर दर के लिए नाम दबाएँ।")}</p>
      </Screen>
    </Staff>
  );
}
