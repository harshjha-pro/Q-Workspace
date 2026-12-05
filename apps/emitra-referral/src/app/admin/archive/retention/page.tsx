"use client";

import { useMemo, useState } from "react";
import { Trash2, ShieldCheck } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Banner, Btn, Card, Chips, Field, Input, Modal, Screen, toast } from "@/components/ui";
import { DAY, docAccessOf } from "@/lib/store/selectors";

/** Screen 120 – Document Retention Settings (archive retention and deletion period) */
export default function Retention() {
  const { db, act, L } = useAdmin();
  const st = db.settings;
  const [access, setAccess] = useState(String(st.partnerDocAccessDays));
  const [mode, setMode] = useState<"forever" | "days">(st.archiveRetentionDays == null ? "forever" : "days");
  const [days, setDays] = useState(String(st.archiveRetentionDays ?? 730));
  const [purge, setPurge] = useState(false);
  const [typed, setTyped] = useState("");
  const retention = mode === "forever" ? null : Number(days);
  const due = useMemo(() => retention == null ? [] : db.referrals.filter((r) => !r.docsPurged && docAccessOf(db, r).access === "archived" && docAccessOf(db, r).archivesAt!.getTime() + retention * DAY < Date.now()), [db, retention]);
  const dirty = Number(access) !== st.partnerDocAccessDays || retention !== st.archiveRetentionDays;
  const valid = Number(access) >= 1 && (mode === "forever" || Number(days) >= 30);
  return (
    <Staff p="settings" what="retention settings">
      <Screen title={L("Document Retention", "दस्तावेज़ अवधि")} back="/admin/archive/" footer={<Btn block disabled={!dirty || !valid} onClick={() => { act.updateSettings({ partnerDocAccessDays: Number(access), archiveRetentionDays: retention }, `Document rules: partner access ${access} days, archive retention ${retention == null ? "until deleted by admin" : `${retention} days`}`); toast(L("Retention settings saved", "अवधि सेटिंग सहेजी")); }} data-testid="retention-save">{L("Save", "सहेजें")}</Btn>}>
        <Card className="space-y-3">
          <Field label={L("Partner document access after completion (days)", "पूर्ण होने के बाद पार्टनर पहुँच (दिन)")} hint={L("Default 90. After this, documents move to the admin-only archive.", "डिफ़ॉल्ट 90। इसके बाद दस्तावेज़ केवल-एडमिन आर्काइव में जाते हैं।")}><Input inputMode="numeric" value={access} onChange={(e) => setAccess(e.target.value.replace(/\D/g, ""))} data-testid="access-days" /></Field>
        </Card>
        <Card className="space-y-3">
          <div className="text-sm font-semibold">{L("Archive retention", "आर्काइव अवधि")}</div>
          <Chips value={mode} onChange={setMode} options={[{ value: "forever", label: L("Keep until admin deletes", "एडमिन के हटाने तक रखें") }, { value: "days", label: L("Delete after…", "इसके बाद हटाएँ…") }]} />
          {mode === "days" ? <Field label={L("Days after archiving", "आर्काइव के बाद दिन")} hint={L("Minimum 30 days", "कम से कम 30 दिन")}><Input inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} /></Field> : null}
        </Card>
        <Banner tone="green" icon={ShieldCheck}>{L("Financial history (referrals, commission, statements, payments) is permanent and never deleted.", "वित्तीय इतिहास (रेफ़रल, कमीशन, स्टेटमेंट, भुगतान) स्थायी है और कभी नहीं हटता।")}</Banner>
        {retention != null ? (
          <Card>
            <div className="text-sm">{due.length} {L("archived referral(s) are past the retention period.", "संग्रहीत रेफ़रल अवधि पार कर चुके हैं।")}</div>
            <Btn variant="danger-outline" block className="mt-2" icon={Trash2} disabled={!due.length} onClick={() => setPurge(true)}>{L("Delete documents now", "अभी दस्तावेज़ हटाएँ")}</Btn>
          </Card>
        ) : null}
        <Modal open={purge} onClose={() => setPurge(false)} title={L("Delete archived documents?", "संग्रहीत दस्तावेज़ हटाएँ?")}>
          <p className="text-sm text-muted">{due.length} {L("referrals' documents will be permanently deleted. This cannot be undone.", "रेफ़रल के दस्तावेज़ स्थायी रूप से हटेंगे। यह वापस नहीं होगा।")}</p>
          <Field label={`${L("Type", "टाइप करें")} DELETE`}><Input value={typed} onChange={(e) => setTyped(e.target.value)} /></Field>
          <Btn variant="danger" block className="mt-3" disabled={typed !== "DELETE"} onClick={() => { act.purgeDocs(due.map((r) => r.id), `Retention policy (${retention} days)`); setPurge(false); setTyped(""); toast(L("Documents deleted", "दस्तावेज़ हटाए गए")); }}>{L("Delete", "हटाएँ")}</Btn>
        </Modal>
      </Screen>
    </Staff>
  );
}
