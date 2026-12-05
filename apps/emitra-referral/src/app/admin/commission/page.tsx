"use client";

import { useState } from "react";
import { Percent, Grid3X3, Info, Lock } from "lucide-react";
import { useAdmin, Staff } from "@/components/admin";
import { Banner, Btn, Card, Input, Modal, Row, List, IconTile, Screen, inr, toast } from "@/components/ui";
import { commissionOn } from "@/lib/commission";

/** Screen 82 – Commission Settings (global default rate) */
export default function CommissionSettings() {
  const { db, act, L } = useAdmin();
  const cur = db.settings.defaultCommissionRate;
  const [rate, setRate] = useState(String(cur));
  const [confirm, setConfirm] = useState(false);
  const n = Number(rate);
  const valid = rate !== "" && n >= 0 && n <= 100;
  const inherited = db.partners.filter((p) => p.status === "active").length - new Set(db.rules.filter((r) => r.serviceId === null).map((r) => r.partnerId)).size;
  const svcInherit = db.services.filter((s) => s.defaultRate == null).length;
  return (
    <Staff p="settings" what="commission settings">
      <Screen title={L("Commission Settings", "कमीशन सेटिंग")} back="/admin/more/">
        <Card className="text-center">
          <div className="text-sm text-muted">{L("Global default commission rate", "वैश्विक डिफ़ॉल्ट कमीशन दर")}</div>
          <div className="mx-auto mt-2 flex max-w-40 items-center gap-2"><Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))} className="text-center text-2xl font-bold" aria-label="Global rate" data-testid="global-rate" /><Percent className="size-6 text-muted" /></div>
          <div className="mt-2 text-xs text-muted">{L("Of service fee only – never government fee", "केवल सेवा शुल्क पर – सरकारी शुल्क पर कभी नहीं")}</div>
        </Card>
        {valid ? <Banner tone="blue" icon={Info}>{L("Example", "उदाहरण")}: ₹1,000 {L("service fee", "सेवा शुल्क")} × {n}% = <b>{inr(commissionOn(100000, n))}</b></Banner> : null}
        <Btn block disabled={!valid || n === cur} onClick={() => setConfirm(true)} data-testid="global-save">{L("Update global rate", "वैश्विक दर अपडेट करें")}</Btn>
        <List>
          <Row href="/admin/commission/matrix/" left={<IconTile icon={Grid3X3} tone="purple" size="sm" />} title={L("Commission matrix", "कमीशन मैट्रिक्स")} sub={L("Partners × services, overrides", "पार्टनर × सेवाएँ, ओवरराइड")} />
          <Row href="/admin/services/" left={<IconTile icon={Percent} tone="blue" size="sm" />} title={L("Service default rates", "सेवा डिफ़ॉल्ट दरें")} sub={`${db.services.length - svcInherit} ${L("services have their own default", "सेवाओं की अपनी डिफ़ॉल्ट")}`} />
        </List>
        <Banner tone="orange" icon={Lock}>{L("Rates are locked on each referral at submission. Changing the global rate affects only new referrals.", "हर रेफ़रल पर जमा करते समय दर लॉक होती है। वैश्विक दर बदलने से केवल नए रेफ़रल प्रभावित होंगे।")}</Banner>
        <Modal open={confirm} onClose={() => setConfirm(false)} title={L("Change global rate?", "वैश्विक दर बदलें?")}>
          <p className="text-sm">{cur}% → <b>{n}%</b></p>
          <p className="mt-1 text-sm text-muted">{L(`Applies to new referrals from ~${Math.max(0, inherited)} partners and ${svcInherit} services that inherit the global rate. Partner and service overrides are unchanged.`, `वैश्विक दर अपनाने वाले ~${Math.max(0, inherited)} पार्टनर और ${svcInherit} सेवाओं के नए रेफ़रल पर लागू। ओवरराइड नहीं बदलेंगे।`)}</p>
          <Btn block className="mt-4" onClick={() => { act.setGlobalRate(n); setConfirm(false); toast(L("Global rate updated", "वैश्विक दर अपडेट")); }} data-testid="global-confirm">{L("Confirm", "पुष्टि करें")}</Btn>
        </Modal>
      </Screen>
    </Staff>
  );
}
