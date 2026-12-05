"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { UserCheck } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Btn, Field, Input, Banner } from "@/components/ui";
import { useDraft, WizardScreen, stepUrl } from "@/components/wizard";
import { normaliseVehicleNo } from "@/lib/referral";
import { isActiveCase } from "@/lib/store/selectors";

/** Screen 15 – Customer Details (with repeat-customer suggestion and duplicate check) */
export default function CustomerDetails() {
  const { refs, L } = usePartner();
  const { draft, update, id } = useDraft();
  const router = useRouter();
  const [err, setErr] = useState<Record<string, string>>({});
  const mobile = draft?.customer.mobile ?? "";
  const repeat = useMemo(() => {
    if (!/^[6-9]\d{9}$/.test(mobile)) return null;
    const past = refs.filter((r) => r.customer.mobile === mobile).sort((a, b) => b.submittedAt - a.submittedAt);
    return past.length ? { name: past[0].customer.name, vehicle: past[0].vehicleNo, count: past.length } : null;
  }, [mobile, refs]);
  if (!draft) return <WizardScreen title="" step={1} draft={draft}>{null}</WizardScreen>;
  const next = () => {
    const e: Record<string, string> = {};
    if (draft.customer.name.trim().length < 3) e.name = L("Enter customer's full name", "ग्राहक का पूरा नाम दर्ज करें");
    if (!/^[6-9]\d{9}$/.test(draft.customer.mobile)) e.mobile = L("Enter a valid 10-digit mobile number", "मान्य 10 अंकों का मोबाइल नंबर दर्ज करें");
    const v = normaliseVehicleNo(draft.vehicleNo);
    const needsVehicle = draft.serviceIds.some((s) => !["learner", "dl-renew"].includes(s));
    if (needsVehicle && !/^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(v)) e.vehicle = L("Enter vehicle number like RJ14AB1234", "वाहन नंबर जैसे RJ14AB1234 दर्ज करें");
    setErr(e);
    if (Object.keys(e).length) return;
    // Screen 128 – duplicate check: same vehicle + service with an open referral.
    const dup = v ? refs.find((r) => r.vehicleNo === v && isActiveCase(r) && r.lines.some((l) => draft.serviceIds.includes(l.serviceId))) : undefined;
    if (dup && draft.duplicateAcknowledged !== dup.id) return router.push(stepUrl("duplicate", id, `&ref=${dup.id}`));
    router.push(stepUrl("details", id));
  };
  return (
    <WizardScreen title={L("Customer Details", "ग्राहक विवरण")} step={1} draft={draft} footer={<Btn block onClick={next} data-testid="customer-continue">{L("Continue", "आगे बढ़ें")}</Btn>}>
      <Field label={L("Mobile Number", "मोबाइल नंबर")} required error={err.mobile}>
        <Input inputMode="numeric" maxLength={10} value={draft.customer.mobile} placeholder="98765 43210" onChange={(e) => update((d) => { d.customer.mobile = e.target.value.replace(/\D/g, "").slice(0, 10); })} />
      </Field>
      {repeat && repeat.name !== draft.customer.name ? (
        <button onClick={() => update((d) => { d.customer.name = repeat.name; if (!d.vehicleNo) d.vehicleNo = repeat.vehicle; })} className="w-full text-left">
          <Banner tone="green" icon={UserCheck}>{L("Repeat customer", "पुराने ग्राहक")}: <b>{repeat.name}</b> ({repeat.count} {L("past referrals", "पिछले रेफ़रल")}) · {L("Tap to fill", "भरने के लिए टैप करें")}</Banner>
        </button>
      ) : null}
      <Field label={L("Customer Name", "ग्राहक का नाम")} required error={err.name}>
        <Input value={draft.customer.name} autoComplete="off" placeholder="Rahul Sharma" onChange={(e) => update((d) => { d.customer.name = e.target.value; })} />
      </Field>
      <Field label={L("Vehicle Registration No.", "वाहन पंजीकरण नंबर")} required={draft.serviceIds.some((s) => !["learner", "dl-renew"].includes(s))} error={err.vehicle}>
        <Input value={draft.vehicleNo} placeholder="RJ14AB1234" autoCapitalize="characters" onChange={(e) => update((d) => { d.vehicleNo = e.target.value.toUpperCase(); })} />
      </Field>
    </WizardScreen>
  );
}
