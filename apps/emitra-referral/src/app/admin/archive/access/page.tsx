"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { Eye, Download, Upload, CheckCircle2, XCircle, Trash2, KeyRound, type LucideIcon } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Chips, Empty, IconTile, Screen, SearchBox, fmtDateTime, useParam, type Tone } from "@/components/ui";

const ICON: Record<string, [LucideIcon, Tone]> = { "doc.view": [Eye, "blue"], "doc.download": [Download, "purple"], "doc.upload": [Upload, "green"], "doc.approve": [CheckCircle2, "green"], "doc.reject": [XCircle, "orange"], "doc.purge": [Trash2, "red"] };

/** Screen 119 – Document Access History (who viewed, uploaded or downloaded and when) */
function Inner() {
  const { db, L, userName } = useAdmin();
  const [f, setF] = useState<"all" | "doc.view" | "doc.download" | "doc.upload" | "archive">("all");
  const [q, setQ] = useState(useParam("ref") ?? "");
  const list = db.audit
    .filter((a) => a.entity === "document" || a.action.startsWith("archive."))
    .filter((a) => f === "all" || (f === "archive" ? a.action.startsWith("archive.") : a.action === f))
    .filter((a) => !q || `${a.detail}${userName(a.actor)}${a.reason ?? ""}`.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 200);
  return (
    <Staff p="documents" what="document access history">
      <Screen title={L("Document Access History", "दस्तावेज़ एक्सेस इतिहास")} back="/admin/archive/">
        <SearchBox value={q} onChange={setQ} placeholder={L("Referral ID, person, reason", "रेफ़रल आईडी, व्यक्ति, कारण")} />
        <Chips value={f} onChange={setF} options={[{ value: "all", label: L("All", "सभी") }, { value: "doc.view", label: L("Viewed", "देखा") }, { value: "doc.download", label: L("Downloaded", "डाउनलोड") }, { value: "doc.upload", label: L("Uploaded", "अपलोड") }, { value: "archive", label: L("Archive requests", "आर्काइव अनुरोध") }]} />
        {list.length ? (
          <div className="card divide-y divide-line overflow-hidden p-0">
            {list.map((a) => {
              const [Icon, tone] = ICON[a.action] ?? [KeyRound, "gray" as Tone];
              const ref = a.detail.match(/EM-\d+/)?.[0];
              return (
                <div key={a.id} className="flex gap-3 px-4 py-3" data-testid="access-row">
                  <IconTile icon={Icon} tone={tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm">{a.detail}</div>
                    {a.reason ? <div className="text-xs text-warning">{L("Reason", "कारण")}: {a.reason}</div> : null}
                    <div className="text-xs text-muted">{userName(a.actor)} · {fmtDateTime(a.at)}{ref ? <> · <Link href={`/admin/referral/?id=${ref}`} className="text-blue">{ref}</Link></> : null}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : <Empty icon={Eye} title={L("No entries", "कोई प्रविष्टि नहीं")} />}
      </Screen>
    </Staff>
  );
}

export default function AccessHistory() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
