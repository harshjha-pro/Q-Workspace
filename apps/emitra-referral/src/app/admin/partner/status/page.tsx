"use client";

import { Suspense, useState } from "react";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { Staff, PartnerStatusPill } from "@/components/admin";
import { useAdminPartner, PartnerNotFound } from "@/components/admin-partner";
import { Banner, Btn, Card, Field, Input, Screen, SectionTitle, Select, TextArea, fmtDateTime, toast } from "@/components/ui";

/** Screen 77 – Suspend / Reactivate Partner (reason, typed confirmation, access status, history) */
function Inner() {
  const { db, p, act, L, userName } = useAdminPartner();
  const [reason, setReason] = useState("");
  const [preset, setPreset] = useState("");
  const [typed, setTyped] = useState("");
  if (!p) return <PartnerNotFound />;
  const suspending = p.status === "active";
  const word = suspending ? "SUSPEND" : "REACTIVATE";
  const users = db.users.filter((u) => u.partnerId === p.id);
  const why = preset === "other" || !preset ? reason.trim() : `${preset}${reason.trim() ? ` – ${reason.trim()}` : ""}`;
  const ok = typed.trim().toUpperCase() === word && (suspending ? why.length >= 5 : true);
  const go = () => {
    act.setPartnerStatus(p.id, suspending ? "suspended" : "active", why || "Reactivated");
    toast(suspending ? L("Partner suspended", "पार्टनर निलंबित") : L("Partner reactivated", "पार्टनर फिर सक्रिय"));
    setTyped(""); setReason(""); setPreset("");
  };
  return (
    <Screen title={suspending ? L("Suspend Partner", "पार्टनर निलंबित करें") : L("Reactivate Partner", "पार्टनर फिर सक्रिय करें")} back={`/admin/partner/?id=${p.id}`} sub={p.centreName}>
      <Card className="flex items-center justify-between"><span className="text-sm">{L("Current status", "वर्तमान स्थिति")}</span><PartnerStatusPill p={p} /></Card>
      <Card className="text-sm">
        <SectionTitle>{L("Access", "पहुँच")}</SectionTitle>
        <p className="text-muted">{suspending ? L(`Suspending blocks login for ${users.length} user(s) of this centre and stops new referrals. Existing referrals and financial history are kept; dues remain payable.`, `निलंबन से इस केंद्र के ${users.length} यूज़र का लॉगिन रुकेगा और नए रेफ़रल बंद होंगे। मौजूदा रेफ़रल और वित्तीय इतिहास रहेगा।`) : L("Reactivating restores login and referral creation for all users of this centre.", "फिर सक्रिय करने से इस केंद्र के सभी यूज़र का लॉगिन और रेफ़रल बनाना शुरू होगा।")}</p>
      </Card>
      {suspending ? (
        <>
          <Field label={L("Reason", "कारण")} required>
            <Select value={preset} onChange={(e) => setPreset(e.target.value)} options={[{ value: "", label: L("Select reason…", "कारण चुनें…") }, { value: "Incomplete KYC documents", label: "Incomplete KYC documents" }, { value: "Overdue payments", label: "Overdue payments" }, { value: "Policy violation", label: "Policy violation" }, { value: "Requested by partner", label: "Requested by partner" }, { value: "other", label: L("Other", "अन्य") }]} data-testid="suspend-preset" />
          </Field>
          <Field label={L("Details (shown to partner)", "विवरण (पार्टनर को दिखेगा)")}><TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        </>
      ) : null}
      <Field label={`${L("Type", "टाइप करें")} ${word} ${L("to confirm", "पुष्टि के लिए")}`} required><Input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" data-testid="suspend-typed" /></Field>
      <Btn variant={suspending ? "danger" : "primary"} block icon={suspending ? ShieldAlert : ShieldCheck} disabled={!ok} onClick={go} data-testid="suspend-confirm">{suspending ? L("Suspend partner", "पार्टनर निलंबित करें") : L("Reactivate partner", "पार्टनर फिर सक्रिय करें")}</Btn>
      {p.status !== "active" && p.status !== "suspended" ? <Banner tone="orange">{L("This partner is not active yet. Approve from the partner profile.", "यह पार्टनर अभी सक्रिय नहीं है। प्रोफ़ाइल से स्वीकृत करें।")}</Banner> : null}
      <SectionTitle>{L("History", "इतिहास")}</SectionTitle>
      <Card>{p.statusHistory.slice().reverse().map((h, i) => <div key={i} className="border-b border-line py-2 text-sm last:border-0"><b className="capitalize">{h.status.replace("_", " ")}</b>{h.reason ? ` – ${h.reason}` : ""}<div className="text-xs text-muted">{userName(h.by)} · {fmtDateTime(h.at)}</div></div>)}</Card>
    </Screen>
  );
}

export default function PartnerStatus() {
  return <Staff p="partners" what="partner status"><Suspense fallback={null}><Inner /></Suspense></Staff>;
}
