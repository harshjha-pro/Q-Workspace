"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Trash2, Camera, RefreshCw, Upload } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Btn, Progress, fmtSize, Banner } from "@/components/ui";
import { DocThumb } from "@/components/docs";
import { useDraft, WizardScreen, requiredDocs, stepUrl } from "@/components/wizard";

/** Screen 17 – Document Checklist */
export default function DocChecklist() {
  const { db, L } = usePartner();
  const { draft, update, id } = useDraft();
  const router = useRouter();
  if (!draft) return <WizardScreen title="" step={3} draft={draft}>{null}</WizardScreen>;
  const reqs = requiredDocs(db, draft);
  const mandatory = reqs.filter((q) => q.required);
  const docFor = (q: (typeof reqs)[number]) => draft.docs.find((x) => x.reqId === q.id || x.reqName === q.name);
  const doneCount = mandatory.filter((q) => docFor(q)).length;
  const allDone = doneCount === mandatory.length;
  return (
    <WizardScreen title={L("Upload Documents", "दस्तावेज़ अपलोड करें")} step={3} draft={draft}
      footer={<Btn block disabled={!allDone} onClick={() => router.push(stepUrl("uploads", id))} data-testid="docs-continue">{allDone ? L("Continue", "आगे बढ़ें") : `${mandatory.length - doneCount} ${L("required documents missing", "आवश्यक दस्तावेज़ बाकी")}`}</Btn>}>
      <div>
        <div className="mb-1 flex justify-between text-sm"><span>{doneCount} {L("of", "में से")} {mandatory.length} {L("uploaded", "अपलोड")}</span><span className="text-muted">{Math.round((doneCount / Math.max(1, mandatory.length)) * 100)}%</span></div>
        <Progress value={(doneCount / Math.max(1, mandatory.length)) * 100} />
      </div>
      <div className="space-y-3">
        {reqs.map((q) => {
          const d = docFor(q);
          return (
            <div key={q.id} className="card p-3" data-testid={`req-${q.name}`}>
              <div className="flex items-center gap-2">
                {d ? <CheckCircle2 className="size-5 text-green" /> : <Circle className="size-5 text-line" />}
                <div className="flex-1 text-sm font-semibold">{L(q.name, q.nameHi)} <span className={`text-xs font-normal ${q.required ? "text-danger" : "text-muted"}`}>({q.required ? L("Mandatory", "अनिवार्य") : L("Optional", "वैकल्पिक")})</span></div>
              </div>
              {d ? (
                <div className="mt-2 flex items-center gap-3 rounded-xl bg-canvas p-2">
                  <DocThumb id={d.id} hasBlob name={d.fileName} className="size-12" />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="truncate font-medium text-ink">{d.fileName}</div>
                    <div className="text-muted">{fmtSize(d.size)}{d.pages > 1 ? ` · ${d.pages} ${L("pages", "पेज")}` : ""} · {d.state === "uploaded" ? L("Uploaded", "अपलोड हुआ") : d.state === "waiting" ? L("Saved on phone – waiting for internet", "फ़ोन पर सहेजा – इंटरनेट का इंतज़ार") : `${L("Uploading", "अपलोड हो रहा")} ${d.progress}%`}</div>
                  </div>
                  <Link aria-label="Re-upload" href={stepUrl("capture", id, `&req=${q.id}`)} className="rounded-full p-2 text-blue"><RefreshCw className="size-4" /></Link>
                  <button aria-label="Remove" onClick={() => update((dr) => { dr.docs = dr.docs.filter((x) => x.id !== d.id); })} className="rounded-full p-2 text-danger"><Trash2 className="size-4" /></button>
                </div>
              ) : draft.training ? (
                <button onClick={() => update((dr) => { dr.docs.push({ id: `train-${q.id}-${Date.now()}`, serviceId: q.serviceId, reqId: q.id, reqName: q.name, fileName: `sample-${q.name.toLowerCase().replace(/\W+/g, "-")}.jpg`, size: 180_000, mime: "image/jpeg", pages: 1, state: "uploaded", progress: 100 }); })}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50 py-3 text-sm font-semibold text-ink" data-testid={`sample-${q.name}`}>
                  <Upload className="size-4" /> {L("Use sample document (training)", "नमूना दस्तावेज़ उपयोग करें (प्रशिक्षण)")}
                </button>
              ) : (
                <Link href={stepUrl("capture", id, `&req=${q.id}`)} className="mt-2 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue/30 py-3 text-sm font-semibold text-blue">
                  <Camera className="size-4" /> {L("Capture / Upload", "फ़ोटो लें / अपलोड करें")} <Upload className="size-4" />
                </Link>
              )}
            </div>
          );
        })}
      </div>
      <Banner tone="blue">{L("Accepted: JPG, PNG or PDF. Photos are compressed before upload.", "स्वीकार्य: JPG, PNG या PDF। अपलोड से पहले फ़ोटो कंप्रेस होती हैं।")}</Banner>
    </WizardScreen>
  );
}
