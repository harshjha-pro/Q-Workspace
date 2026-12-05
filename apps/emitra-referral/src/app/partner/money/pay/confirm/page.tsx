"use client";

import { Suspense, useState } from "react";
import { CheckCircle2, Share2, Upload, ImageIcon } from "lucide-react";
import { useStatement } from "@/components/money";
import { Perm } from "@/components/partner";
import { Btn, Card, Field, Input, Screen, fmtDate, inr } from "@/components/ui";
import { uid } from "@/lib/store";

/** Screen 39 – Payment Confirmation (UTR + optional screenshot) */
function Inner() {
  const { s, act, partner, L } = useStatement();
  const [utr, setUtr] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [done, setDone] = useState<{ utr: string; at: number; amount: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!s) return null;
  const submit = async () => {
    const u = utr.trim().toUpperCase();
    if (!/^[A-Z0-9]{10,22}$/.test(u)) return setErr(L("Enter a valid UTR / reference number (10–22 letters or digits)", "मान्य UTR / संदर्भ संख्या दर्ज करें (10–22 अक्षर या अंक)"));
    const id = uid("pay");
    if (proof) await act.saveBlob(`${id}#0`, proof);
    act.submitPayment(partner.id, s.weekKey, s.net, u, !!proof, id);
    setDone({ utr: u, at: Date.now(), amount: s.net });
  };
  if (done)
    return (
      <Screen title={L("Payment", "भुगतान")}>
        <div className="flex flex-col items-center pt-6 text-center">
          <CheckCircle2 className="size-20 text-green" />
          <h1 className="mt-3 text-2xl font-bold">{L("Payment Submitted Successfully!", "भुगतान सफलतापूर्वक जमा हुआ!")}</h1>
          <div className="mt-4 text-sm text-muted">{L("Your UTR Number is", "आपका UTR नंबर है")}</div>
          <div className="text-xl font-bold" data-testid="utr-done">{done.utr}</div>
        </div>
        <Card className="grid grid-cols-2 text-center">
          <div><div className="text-xs text-muted">{L("Amount", "राशि")}</div><div className="font-bold">{inr(done.amount)}</div></div>
          <div><div className="text-xs text-muted">{L("Date", "तिथि")}</div><div className="font-bold">{fmtDate(done.at)}</div></div>
        </Card>
        <Btn variant="dark" block href={`/partner/money/pay/status/?week=${s.weekKey}`}>{L("Done", "हो गया")}</Btn>
        <Btn variant="ghost" block icon={Share2} onClick={() => navigator.share?.({ title: "Payment receipt", text: `${partner.centreName} paid ${inr(done.amount)} for week ${s.weekKey}. UTR ${done.utr}` })}>{L("Share Receipt", "रसीद साझा करें")}</Btn>
      </Screen>
    );
  return (
    <Screen title={L("Confirm Payment", "भुगतान की पुष्टि")} back>
      <Card className="text-center"><div className="text-sm text-muted">{L("Amount paid", "भुगतान राशि")}</div><div className="text-2xl font-bold">{inr(s.net)}</div></Card>
      <Field label={L("UTR / Reference Number", "UTR / संदर्भ संख्या")} required error={err} hint={L("Find it in your UPI app's payment details", "यह आपके UPI ऐप के भुगतान विवरण में मिलेगा")}>
        <Input value={utr} onChange={(e) => { setErr(null); setUtr(e.target.value.replace(/\s/g, "")); }} placeholder="UTR1234567890" autoCapitalize="characters" data-testid="utr-input" />
      </Field>
      <label className="card flex cursor-pointer items-center gap-3 p-4">
        {proof ? <ImageIcon className="size-6 text-green" /> : <Upload className="size-6 text-blue" />}
        <span className="flex-1 text-sm">{proof ? proof.name : L("Upload payment screenshot (optional)", "भुगतान स्क्रीनशॉट अपलोड करें (वैकल्पिक)")}</span>
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => setProof(e.target.files?.[0] ?? null)} />
      </label>
      <Btn block onClick={submit} data-testid="submit-utr">{L("Submit", "जमा करें")}</Btn>
    </Screen>
  );
}

export default function Confirm() {
  return <Perm p="view_earnings" what="make payments"><Suspense fallback={null}><Inner /></Suspense></Perm>;
}
