"use client";

import { useMemo, useState } from "react";
import { Download, ScrollText } from "lucide-react";
import { useAdmin } from "@/components/admin";
import { Btn, Empty, NoAccess, Screen, SearchBox, Select, downloadFile, fmtDateTime, toCsv } from "@/components/ui";
import { DAY } from "@/lib/store/selectors";

/** Screen 121 – Audit Log (searchable actions, date, person and action filters) */
export default function Audit() {
  const { db, me, L, userName, can } = useAdmin();
  const [q, setQ] = useState("");
  const [person, setPerson] = useState("");
  const [action, setAction] = useState("");
  const [days, setDays] = useState("30");
  const [n, setN] = useState(80);
  const actions = useMemo(() => [...new Set(db.audit.map((a) => a.action.split(".")[0]))].sort(), [db.audit]);
  const people = useMemo(() => [...new Set(db.audit.map((a) => a.actor))], [db.audit]);
  const list = db.audit.filter((a) =>
    (days === "all" || a.at >= Date.now() - Number(days) * DAY) && (!person || a.actor === person) && (!action || a.action.startsWith(`${action}.`)) &&
    (!q || `${a.detail} ${a.reason ?? ""} ${a.action}`.toLowerCase().includes(q.toLowerCase())));
  if (me.role !== "admin_owner" && !can("settings")) return <NoAccess what="the audit log" />;
  return (
    <Screen title={L("Audit Log", "ऑडिट लॉग")} back="/admin/more/" right={<button aria-label="Export CSV" onClick={() => downloadFile("audit-log.csv", toCsv([["Time", "Person", "Action", "Entity", "Detail", "Reason"], ...list.map((a) => [new Date(a.at).toISOString(), userName(a.actor), a.action, a.entity, a.detail, a.reason ?? ""])]))} className="rounded-full p-2 hover:bg-white/10"><Download className="size-5" /></button>}>
      <SearchBox value={q} onChange={setQ} placeholder={L("Search actions", "कार्रवाई खोजें")} />
      <div className="grid grid-cols-3 gap-2">
        <Select aria-label="Date" value={days} onChange={(e) => setDays(e.target.value)} options={[{ value: "1", label: L("Today", "आज") }, { value: "7", label: "7d" }, { value: "30", label: "30d" }, { value: "all", label: L("All", "सभी") }]} />
        <Select aria-label="Person" value={person} onChange={(e) => setPerson(e.target.value)} options={[{ value: "", label: L("Anyone", "कोई भी") }, ...people.map((p) => ({ value: p, label: userName(p) }))]} />
        <Select aria-label="Action" value={action} onChange={(e) => setAction(e.target.value)} options={[{ value: "", label: L("All actions", "सभी") }, ...actions.map((a) => ({ value: a, label: a }))]} data-testid="audit-action" />
      </div>
      <div className="text-sm text-muted" data-testid="audit-count">{list.length} {L("entries", "प्रविष्टियाँ")}</div>
      {list.length ? (
        <div className="card divide-y divide-line overflow-hidden p-0">
          {list.slice(0, n).map((a) => (
            <div key={a.id} className="px-4 py-2.5">
              <div className="flex items-start justify-between gap-2"><span className="text-sm">{a.detail}</span><code className="shrink-0 rounded bg-slate-100 px-1.5 text-[10px] text-muted">{a.action}</code></div>
              {a.reason ? <div className="text-xs text-warning">{L("Reason", "कारण")}: {a.reason}</div> : null}
              <div className="text-xs text-muted">{userName(a.actor)} · {fmtDateTime(a.at)}</div>
            </div>
          ))}
        </div>
      ) : <Empty icon={ScrollText} title={L("No entries", "कोई प्रविष्टि नहीं")} />}
      {list.length > n ? <Btn variant="outline" block onClick={() => setN(n + 80)}>{L("Load more", "और दिखाएँ")}</Btn> : null}
    </Screen>
  );
}
