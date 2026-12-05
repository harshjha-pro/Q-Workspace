"use client";

import { useRouter } from "next/navigation";
import { usePartnerReferral, NotFound } from "@/components/partner-ref";
import { Banner, Screen, toast, useParam } from "@/components/ui";
import { DocCapture } from "@/components/docs";
import { uid } from "@/lib/store";
import { docAccessOf } from "@/lib/store/selectors";

/** Upload / re-upload a document on a submitted referral (uses screen 18 capture). */
export default function ReferralUpload() {
  const { db, r, act, prefs, L, svc, can } = usePartnerReferral();
  const router = useRouter();
  const reqId = useParam("req");
  const name = useParam("name");
  const replace = useParam("replace");
  if (!r) return <NotFound />;
  const req = r.lines.flatMap((l) => svc(l.serviceId)?.docs ?? []).find((q) => q.id === reqId || q.name === name);
  const reqName = req?.name ?? name ?? "Document";
  if (!can("upload_documents")) return <Screen title={reqName} back><Banner tone="red">{L("You don't have permission to upload documents.", "आपको दस्तावेज़ अपलोड करने की अनुमति नहीं है।")}</Banner></Screen>;
  if (docAccessOf(db, r).access === "archived") return <Screen title={reqName} back><Banner tone="gray">{L("Documents for this referral are archived.", "इस रेफ़रल के दस्तावेज़ संग्रहीत हैं।")}</Banner></Screen>;
  return (
    <Screen title={L("Capture Document", "दस्तावेज़ कैप्चर करें")} back sub={`${r.id} · ${reqName}`}>
      <DocCapture title={reqName} lowData={prefs.lowData} onCancel={() => router.back()}
        onSave={async (pages, meta) => {
          const id = uid("doc");
          for (let i = 0; i < pages.length; i++) await act.saveBlob(`${id}#${i}`, pages[i]);
          act.uploadReferralDoc(r.id, req?.id ?? reqId ?? reqName, reqName, { id, fileName: meta.fileName, size: meta.size, mime: meta.mime, pages: pages.length }, replace ?? undefined);
          toast(L("Document uploaded", "दस्तावेज़ अपलोड हुआ"));
          router.replace(`/partner/referral/?id=${r.id}`);
        }} />
    </Screen>
  );
}
