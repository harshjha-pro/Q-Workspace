"use client";

import { useRouter } from "next/navigation";
import { CheckCircle2, CloudOff, Loader2, RotateCcw, Smartphone, AlertCircle } from "lucide-react";
import { usePartner } from "@/components/partner";
import { Btn, Progress, fmtSize, Banner } from "@/components/ui";
import { useDraft, WizardScreen, stepUrl } from "@/components/wizard";
import { useOnline } from "@/components/shell";

/** Screen 19 – Upload Progress */
export default function Uploads() {
  const { L } = usePartner();
  const { draft, update, id } = useDraft();
  const router = useRouter();
  const online = useOnline();
  if (!draft) return <WizardScreen title="" step={3} draft={draft}>{null}</WizardScreen>;
  const done = draft.docs.filter((d) => d.state === "uploaded").length;
  const all = draft.docs.length;
  return (
    <WizardScreen title={L("Upload Progress", "अपलोड प्रगति")} step={3} draft={draft}
      footer={<Btn block onClick={() => router.push(stepUrl("amount", id))} data-testid="uploads-continue">{done === all ? L("Continue", "आगे बढ़ें") : L("Continue – uploads finish in background", "जारी रखें – अपलोड पीछे पूरे होंगे")}</Btn>}>
      {!online ? <Banner tone="orange" icon={CloudOff}>{L("No internet. Files are saved on this phone and will upload automatically when you're back online.", "इंटरनेट नहीं है। फ़ाइलें इस फ़ोन पर सहेजी गई हैं और ऑनलाइन होने पर अपने आप अपलोड होंगी।")}</Banner> : null}
      <div className="text-sm">{done} {L("of", "में से")} {all} {L("files uploaded", "फ़ाइलें अपलोड")}</div>
      <Progress value={(done / Math.max(1, all)) * 100} />
      <div className="space-y-3">
        {draft.docs.map((d) => (
          <div key={d.id} className="card p-3">
            <div className="flex items-center gap-2">
              {d.state === "uploaded" ? <CheckCircle2 className="size-5 text-green" /> : d.state === "waiting" ? <CloudOff className="size-5 text-warning" /> : d.state === "failed" ? <AlertCircle className="size-5 text-danger" /> : <Loader2 className="size-5 animate-spin text-blue" />}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{d.reqName}</div>
                <div className="text-xs text-muted">{d.fileName} · {fmtSize(d.size)}</div>
              </div>
              <span className="flex items-center gap-1 text-[11px] text-success"><Smartphone className="size-3.5" />{L("Saved on phone", "फ़ोन पर")}</span>
            </div>
            {d.state !== "uploaded" ? <div className="mt-2"><Progress value={d.progress} tone={d.state === "waiting" ? "orange" : "blue"} /></div> : null}
            {d.state === "waiting" ? <div className="mt-1 text-xs text-warning">{L("Waiting for internet…", "इंटरनेट का इंतज़ार…")}</div> : null}
            {d.state === "failed" || d.state === "waiting" ? (
              <button className="mt-2 flex items-center gap-1 text-xs font-semibold text-blue" onClick={() => update((dr) => { const x = dr.docs.find((y) => y.id === d.id); if (x) x.state = "saved"; })}><RotateCcw className="size-3.5" />{L("Retry", "पुनः प्रयास")}</button>
            ) : null}
          </div>
        ))}
      </div>
    </WizardScreen>
  );
}
