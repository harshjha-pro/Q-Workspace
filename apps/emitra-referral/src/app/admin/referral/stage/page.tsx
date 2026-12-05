"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, Lock } from "lucide-react";
import { useAdminReferral, RefNotFound, Staff } from "@/components/admin";
import { Banner, Btn, Card, Field, Input, Screen, TextArea, Toggle, toast } from "@/components/ui";

/** Screen 66 – Referral Stage Update */
function Inner() {
  const { db, r, act, L } = useAdminReferral();
  const router = useRouter();
  const svc = r ? db.services.find((s) => s.id === r.lines[0].serviceId) : undefined;
  const [idx, setIdx] = useState<number>(r ? Math.min((svc?.stages.length ?? 1) - 1, r.stageIndex + 1) : 0);
  const [label, setLabel] = useState<string | null>(null);
  const [notify, setNotify] = useState(true);
  const [note, setNote] = useState("");
  if (!r || !svc) return <RefNotFound />;
  const last = svc.stages.length - 1;
  const stage = svc.stages[idx];
  const complete = idx === last;
  const lbl = label ?? stage.customerLabel;
  const save = () => {
    act.updateStage(r.id, idx, { label: lbl, notify: notify && (stage.notifyPartner || complete), note: note.trim(), complete });
    toast(complete ? L("Referral completed – commission confirmed", "रेफ़रल पूर्ण – कमीशन पुष्ट") : L("Stage updated", "चरण अपडेट"));
    router.replace(`/admin/referral/?id=${r.id}`);
  };
  return (
    <Screen title={L("Update Stage", "चरण अपडेट करें")} back={`/admin/referral/?id=${r.id}`} sub={`${r.id} · ${svc.nameEn}`}
      footer={<Btn block onClick={save} data-testid="stage-save">{complete ? L("Mark completed", "पूर्ण करें") : L("Update stage", "चरण अपडेट करें")}</Btn>}>
      <div className="card divide-y divide-line overflow-hidden p-0" role="radiogroup" aria-label="Stage">
        {svc.stages.map((s, i) => (
          <button key={s.id} role="radio" aria-checked={idx === i} disabled={i < r.stageIndex} onClick={() => { setIdx(i); setLabel(null); }}
            className={`flex w-full items-center gap-3 px-4 py-3 text-left disabled:opacity-50 ${idx === i ? "bg-sky" : ""}`} data-testid={`stage-${i}`}>
            <span className={`flex size-6 items-center justify-center rounded-full border-2 text-xs ${i < r.stageIndex ? "border-green bg-green text-white" : idx === i ? "border-blue bg-blue text-white" : "border-line"}`}>{i < r.stageIndex || idx === i ? <Check className="size-3.5" /> : i + 1}</span>
            <span className="flex-1"><span className="block text-sm font-semibold">{s.name}</span><span className="block text-xs text-muted">{L("Customer sees", "ग्राहक देखेगा")}: “{s.customerLabel}”</span></span>
            {i === r.stageIndex ? <span className="text-xs font-semibold text-blue">{L("Current", "वर्तमान")}</span> : null}
          </button>
        ))}
      </div>
      <Field label={L("Customer-visible label", "ग्राहक को दिखने वाला नाम")} hint={L("Shown on the partner app and the customer tracking page", "पार्टनर ऐप और ग्राहक ट्रैकिंग पेज पर दिखेगा")}>
        <Input value={lbl} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      <Card className="px-4 py-1">
        <Toggle label={L("Notify partner", "पार्टनर को सूचित करें")} sub={stage.notifyPartner || complete ? undefined : L("This stage is silent by default", "यह चरण डिफ़ॉल्ट रूप से मौन है")} checked={notify} onChange={setNotify} />
        <div className="flex items-center gap-2 pb-3 text-xs text-muted">{stage.notifyCustomer ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}{stage.notifyCustomer ? L("Customer tracking page will show this update", "ग्राहक ट्रैकिंग पेज पर दिखेगा") : L("Not highlighted to customer", "ग्राहक को नहीं दिखाया जाएगा")}</div>
      </Card>
      <Field label={L("Internal note (staff only)", "आंतरिक नोट (केवल स्टाफ़)")}><TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {complete ? <Banner tone="green" icon={Lock}>{L("Completing confirms commission at the locked rate and adds it to this week's statement.", "पूर्ण करने पर लॉक दर पर कमीशन पुष्ट होगा और इस सप्ताह के स्टेटमेंट में जुड़ेगा।")}</Banner> : null}
    </Screen>
  );
}

export default function StageUpdate() {
  return <Staff p="referrals" what="stage updates"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
