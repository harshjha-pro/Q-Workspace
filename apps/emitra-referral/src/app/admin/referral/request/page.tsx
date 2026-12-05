"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { useAdminReferral, RefNotFound, Staff } from "@/components/admin";
import { Banner, Btn, Card, Field, Input, Screen, Select, TextArea, toast } from "@/components/ui";
import { checklistOf } from "@/lib/store/selectors";

/** Screen 65 – Request Documents */
function Inner() {
  const { db, r, act, L, partnerOf } = useAdminReferral();
  const router = useRouter();
  const [req, setReq] = useState("");
  const [other, setOther] = useState("");
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("3");
  if (!r) return <RefNotFound />;
  const list = checklistOf(db, r);
  const chosen = list.find((x) => x.req.id === req)?.req;
  const name = chosen?.name ?? other.trim();
  const submit = () => {
    act.requestDocuments(r.id, { reqId: chosen?.id, name, reason: reason.trim(), deadline: Date.now() + Number(days) * 86400e3 });
    toast(L("Request sent to partner", "पार्टनर को अनुरोध भेजा"));
    router.replace(`/admin/referral/?id=${r.id}`);
  };
  return (
    <Screen title={L("Request Documents", "दस्तावेज़ माँगें")} back={`/admin/referral/?id=${r.id}`} sub={`${r.id} · ${r.customer.name}`}>
      <Field label={L("Document", "दस्तावेज़")} required>
        <Select value={req} onChange={(e) => setReq(e.target.value)} data-testid="req-doc" options={[{ value: "", label: L("Select document…", "दस्तावेज़ चुनें…") }, ...list.map(({ req, doc }) => ({ value: req.id, label: `${req.name}${doc ? ` (${doc.status})` : ` – ${L("missing", "बाकी")}`}` })), { value: "other", label: L("Other document…", "अन्य दस्तावेज़…") }]} />
      </Field>
      {req === "other" ? <Field label={L("Document name", "दस्तावेज़ का नाम")} required><Input value={other} onChange={(e) => setOther(e.target.value)} /></Field> : null}
      <Field label={L("Reason / correction needed", "कारण / सुधार")} required><TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="req-reason" /></Field>
      <Field label={L("Deadline", "समय सीमा")}><Select value={days} onChange={(e) => setDays(e.target.value)} options={[{ value: "1", label: L("1 day", "1 दिन") }, { value: "2", label: L("2 days", "2 दिन") }, { value: "3", label: L("3 days", "3 दिन") }, { value: "7", label: L("7 days", "7 दिन") }]} /></Field>
      <Card className="text-sm"><Bell className="mr-1 inline size-4 text-blue" />{L("Partner will be notified", "पार्टनर को सूचित किया जाएगा")}: <b>{partnerOf(r.partnerId)?.centreName}</b>. {L("The referral moves to Needs Action until uploaded.", "अपलोड होने तक रेफ़रल 'कार्रवाई ज़रूरी' में रहेगा।")}</Card>
      {!name || reason.trim().length < 5 ? <Banner tone="gray">{L("Choose a document and write a reason (min 5 characters).", "दस्तावेज़ चुनें और कारण लिखें (कम से कम 5 अक्षर)।")}</Banner> : null}
      <Btn block disabled={!name || reason.trim().length < 5} onClick={submit} data-testid="req-send">{L("Send request", "अनुरोध भेजें")}</Btn>
    </Screen>
  );
}

export default function RequestDocs() {
  return <Staff p="referrals" what="document requests"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
