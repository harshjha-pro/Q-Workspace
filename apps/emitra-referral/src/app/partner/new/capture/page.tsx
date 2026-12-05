"use client";

import { useRouter } from "next/navigation";
import { usePartner } from "@/components/partner";
import { Screen, toast, useParam } from "@/components/ui";
import { DocCapture } from "@/components/docs";
import { useDraft, requiredDocs, stepUrl } from "@/components/wizard";
import { uid } from "@/lib/store";

/** Screen 18 – Document Capture (for a draft) */
export default function Capture() {
  const { db, act, prefs, L } = usePartner();
  const { draft, update, id } = useDraft();
  const router = useRouter();
  const reqId = useParam("req");
  if (!draft) return null;
  const q = requiredDocs(db, draft).find((x) => x.id === reqId);
  if (!q) return null;
  return (
    <Screen title={L("Capture Document", "दस्तावेज़ कैप्चर करें")} back sub={L(q.name, q.nameHi)}>
      <DocCapture title={q.name} lowData={prefs.lowData} onCancel={() => router.back()}
        onSave={async (pages, meta) => {
          const docId = uid("doc");
          for (let i = 0; i < pages.length; i++) await act.saveBlob(`${docId}#${i}`, pages[i]);
          update((d) => {
            d.docs = d.docs.filter((x) => !(x.reqId === q.id || x.reqName === q.name));
            d.docs.push({ id: docId, serviceId: q.serviceId, reqId: q.id, reqName: q.name, fileName: meta.fileName, size: meta.size, mime: meta.mime, pages: pages.length, state: "saved", progress: 0 });
          });
          toast(L("Saved on phone", "फ़ोन पर सहेजा गया"));
          router.replace(stepUrl("documents", id));
        }} />
    </Screen>
  );
}
