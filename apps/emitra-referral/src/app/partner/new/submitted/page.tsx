"use client";

import { CheckCircle2, Copy, MessageCircle, Plus, Eye } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Btn, Card, Screen, copyText, useParam, KV, inr } from "@/components/ui";
import { trackUrl, whatsappShare } from "@/lib/track";
import { referralTotalsOf } from "@/lib/store/selectors";

/** Screen 23 – Referral Submitted */
export default function Submitted() {
  const { db, L } = usePartner();
  const pid_ = useParam("id");
  const r = db.referrals.find((x) => x.id === pid_);
  if (!r) return null;
  const url = trackUrl(db, r);
  const t = referralTotalsOf(r);
  const msg = `${L("Your RTO application", "आपका आरटीओ आवेदन")} ${r.id} ${L("has been submitted. Track status:", "जमा हो गया है। स्थिति देखें:")} ${url}`;
  return (
    <Screen title={L("Referral Submitted", "रेफ़रल जमा हुआ")}>
      <div className="flex flex-col items-center pt-4 text-center">
        <CheckCircle2 className="size-20 text-green" />
        <h1 className="mt-3 text-2xl font-bold">{L("Referral Submitted!", "रेफ़रल जमा हुआ!")}</h1>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-sky px-4 py-2">
          <span className="text-sm text-muted">ID:</span><b className="text-lg text-navy" data-testid="submitted-id">{r.id}</b>
          <button aria-label="Copy referral ID" onClick={() => copyText(r.id, L("Referral ID copied", "रेफ़रल आईडी कॉपी हुई"))} className="rounded-full p-1.5 text-blue hover:bg-white"><Copy className="size-4" /></button>
        </div>
        <p className="mt-2 text-sm text-muted">{L("Track your referral anytime.", "अपना रेफ़रल कभी भी ट्रैक करें।")}</p>
      </div>
      <Card>
        <KV k={L("Customer", "ग्राहक")} v={r.customer.name} />
        <KV k={L("Services", "सेवाएँ")} v={r.lines.map((l) => l.serviceName).join(", ")} />
        <KV k={L("Commission (locked)", "कमीशन (लॉक)")} v={`${inr(t.commission)} · ${r.lines.map((l) => `${l.lockedRate}%`).join("/")}`} tone="green" />
        <KV k={L("Amount to remit", "जमा करनी राशि")} v={inr(t.toRemit)} />
      </Card>
      <Btn block icon={MessageCircle} href={whatsappShare(msg, r.customer.mobile)}>{L("Share tracking link on WhatsApp", "WhatsApp पर ट्रैकिंग लिंक भेजें")}</Btn>
      <Btn block variant="outline" icon={Copy} onClick={() => copyText(url, L("Tracking link copied", "ट्रैकिंग लिंक कॉपी हुआ"))}>{L("Copy tracking link", "ट्रैकिंग लिंक कॉपी करें")}</Btn>
      <div className="grid grid-cols-2 gap-3">
        <Btn variant="ghost" icon={Eye} href={`/partner/referral/?id=${r.id}`}>{L("View", "देखें")}</Btn>
        <Btn variant="dark" icon={Plus} href="/partner/new/">{L("Add another", "एक और जोड़ें")}</Btn>
      </div>
    </Screen>
  );
}
