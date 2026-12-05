"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Smartphone } from "lucide-react";
import { useAdmin, useDues, Staff } from "@/components/admin";
import { Btn, Card, Chips, Field, Screen, TextArea, fmtDate, inr, toast, useParam } from "@/components/ui";

/** Screen 98 – Send Payment Reminder (individual or bulk, WhatsApp/SMS) */
function Inner() {
  const { db, act, L } = useAdmin();
  const router = useRouter();
  const ids = (useParam("p") ?? "").split(",").filter(Boolean);
  const dues = useDues();
  const targets = useMemo(() => dues.filter((d) => ids.includes(d.p.id)), [dues, ids]);
  const [channel, setChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const [lang, setLang] = useState<"hi" | "en">("hi");
  const tpl = lang === "hi"
    ? "नमस्ते {name}, आपका eMitra रेफ़रल स्टेटमेंट {amount} बकाया है (देय तिथि {due})। कृपया ऐप में 'पैसा' खोलकर UPI से भुगतान करें। धन्यवाद।"
    : "Hello {name}, your eMitra referral statement of {amount} is due (due date {due}). Please open Money in the app and pay by UPI. Thank you.";
  const [msg, setMsg] = useState<string | null>(null);
  const text = msg ?? tpl;
  const fill = (d: (typeof targets)[number]) => text.replace("{name}", d.p.ownerName.split(" ")[0]).replace("{amount}", inr(d.unpaidTotal || d.total)).replace("{due}", d.unpaid[0] ? fmtDate(d.unpaid[0].dueAt) : "—");
  const send = () => {
    act.sendReminder(targets.map((d) => d.p.id), channel, fill(targets[0]), Object.fromEntries(targets.map((d) => [d.p.id, d.unpaid[0]?.weekKey ?? d.open[0]?.weekKey ?? "none"])));
    if (targets.length === 1 && channel === "whatsapp") window.open(`https://wa.me/91${targets[0].p.ownerMobile}?text=${encodeURIComponent(fill(targets[0]))}`, "_blank");
    toast(`${L("Reminder sent to", "रिमाइंडर भेजा")} ${targets.length} ${L("partner(s)", "पार्टनर")}`);
    router.back();
  };
  return (
    <Staff p="settlements" what="payment reminders">
      <Screen title={L("Send Reminder", "रिमाइंडर भेजें")} back="/admin/settlements/overdue/" sub={`${targets.length} ${L("recipient(s)", "प्राप्तकर्ता")}`}>
        <Card className="max-h-40 overflow-y-auto">
          {targets.map((d) => <div key={d.p.id} className="flex justify-between py-1 text-sm"><span className="truncate">{d.p.centreName}</span><b>{inr(d.unpaidTotal || d.total)}</b></div>)}
          {!targets.length ? <p className="text-sm text-muted">{L("No partners selected", "कोई पार्टनर नहीं चुना")}</p> : null}
        </Card>
        <Chips value={channel} onChange={setChannel} options={[{ value: "whatsapp", label: <span className="flex items-center gap-1"><MessageCircle className="size-4" />WhatsApp</span> }, { value: "sms", label: <span className="flex items-center gap-1"><Smartphone className="size-4" />SMS</span> }]} />
        <Chips value={lang} onChange={(v) => { setLang(v); setMsg(null); }} options={[{ value: "hi", label: "हिंदी" }, { value: "en", label: "English" }]} />
        <Field label={L("Message", "संदेश")} hint="{name}, {amount}, {due}"><TextArea rows={5} value={text} onChange={(e) => setMsg(e.target.value)} data-testid="remind-msg" /></Field>
        {targets[0] ? <Card className="bg-emerald-50 text-sm"><div className="mb-1 text-xs font-semibold text-muted">{L("Preview", "पूर्वावलोकन")}</div>{fill(targets[0])}</Card> : null}
        <Btn block disabled={!targets.length || text.trim().length < 10} onClick={send} data-testid="remind-send">{L("Send", "भेजें")} ({targets.length})</Btn>
        <p className="text-center text-xs text-muted">{L("Sent reminders are logged on each statement and in the audit log.", "भेजे गए रिमाइंडर हर स्टेटमेंट और ऑडिट लॉग में दर्ज होते हैं।")}</p>
      </Screen>
    </Staff>
  );
}

export default function Remind() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
