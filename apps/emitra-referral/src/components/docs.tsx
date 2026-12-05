"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImageIcon, RotateCw, Crop as CropIcon, Wand2, Trash2, Plus, FileText, ScanLine } from "lucide-react";
import { loadBlob } from "@/lib/store";
import { detectEdges, loadBitmap, render, toJpeg, type Crop } from "@/lib/image";
import { Btn, fmtSize, toast } from "./ui";
import { useL } from "@/lib/i18n/LanguageProvider";

/** Thumbnail for a stored document (first page); falls back to an icon tile. */
export function DocThumb({ id, hasBlob, name, className = "size-14" }: { id: string; hasBlob: boolean; name: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!hasBlob) return;
    let u: string | null = null;
    loadBlob(`${id}#0`).then((b) => b && b.type.startsWith("image/") && setUrl((u = URL.createObjectURL(b))));
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [id, hasBlob]);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={name} className={`lowdata-hide ${className} shrink-0 rounded-lg border border-line object-cover`} />
  ) : (
    <span className={`${className} flex shrink-0 items-center justify-center rounded-lg border border-line bg-sky text-blue`} aria-hidden>
      <FileText className="size-6" />
    </span>
  );
}

/** Full preview of a stored document's pages. */
export function DocPages({ id, hasBlob, pages, name, rotate = 0, zoom = 1 }: { id: string; hasBlob: boolean; pages: number; name: string; rotate?: number; zoom?: number }) {
  const [urls, setUrls] = useState<(string | null)[]>([]);
  const [pdf, setPdf] = useState<string | null>(null);
  useEffect(() => {
    if (!hasBlob) return;
    const made: string[] = [];
    Promise.all(Array.from({ length: pages }, (_, i) => loadBlob(`${id}#${i}`))).then((bs) => {
      const list = bs.map((b) => (b ? URL.createObjectURL(b) : null));
      list.forEach((u) => u && made.push(u));
      if (bs[0]?.type === "application/pdf") setPdf(list[0]);
      else setUrls(list);
    });
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, [id, hasBlob, pages]);
  if (!hasBlob) return <SampleDoc name={name} rotate={rotate} zoom={zoom} />;
  if (pdf) return <iframe title={name} src={pdf} className="h-[60vh] w-full rounded-xl border border-line bg-white" />;
  return (
    <div className="space-y-3 overflow-auto">
      {urls.map((u, i) =>
        u ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={u} alt={`${name} page ${i + 1}`} className="mx-auto max-w-full rounded-xl border border-line bg-white transition-transform" style={{ transform: `rotate(${rotate}deg) scale(${zoom})` }} />
        ) : null,
      )}
    </div>
  );
}

/** Illustrative placeholder for seeded demo documents (no real file stored). */
export function SampleDoc({ name, rotate = 0, zoom = 1 }: { name: string; rotate?: number; zoom?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-slate-50 p-4">
      <div className="mx-auto max-w-xs rounded-lg border border-slate-300 bg-white p-4 shadow-sm transition-transform" style={{ transform: `rotate(${rotate}deg) scale(${zoom})` }}>
        <div className="text-center text-[11px] font-semibold text-slate-600">Government of Rajasthan</div>
        <div className="text-center text-xs font-bold text-navy">{name}</div>
        <div className="mt-3 space-y-1.5">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex gap-2"><span className="h-2 w-16 rounded bg-slate-200" /><span className="h-2 flex-1 rounded bg-slate-100" /></div>
          ))}
        </div>
        <div className="mt-3 text-center text-[10px] text-muted">Sample document (demo data)</div>
      </div>
    </div>
  );
}

interface Page { file: File; bmp: ImageBitmap | null; rotate: number; crop: Crop; enhance: boolean; preview: string }

/**
 * Screen 18 – Document Capture. Camera or gallery, automatic edge detection,
 * crop, rotate, enhance and multi-page scanning. Returns compressed pages.
 */
export function DocCapture({ title, lowData, onSave, onCancel }: { title: string; lowData: boolean; onSave: (pages: Blob[], meta: { fileName: string; size: number; mime: string }) => Promise<void> | void; onCancel: () => void }) {
  const L = useL();
  const [pages, setPages] = useState<Page[]>([]);
  const [sel, setSel] = useState(0);
  const [busy, setBusy] = useState(false);
  const cam = useRef<HTMLInputElement>(null);
  const gal = useRef<HTMLInputElement>(null);
  const maxDim = lowData ? 1100 : 1600;

  const refresh = (p: Page) => {
    if (!p.bmp) return p;
    const c = render(p.bmp, { rotate: p.rotate, crop: p.crop, enhance: p.enhance, maxDim: 600 });
    return { ...p, preview: c.toDataURL("image/jpeg", 0.7) };
  };

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    const added: Page[] = [];
    for (const file of Array.from(files)) {
      if (file.type === "application/pdf") {
        if (file.size > 5e6) { toast(L("PDF must be under 5 MB", "PDF 5 MB से कम होनी चाहिए"), "error"); continue; }
        added.push({ file, bmp: null, rotate: 0, crop: { t: 0, r: 0, b: 0, l: 0 }, enhance: false, preview: "" });
        continue;
      }
      if (!file.type.startsWith("image/")) { toast(L("Only photos or PDF allowed", "केवल फ़ोटो या PDF"), "error"); continue; }
      try {
        const bmp = await loadBitmap(file);
        const crop = detectEdges(bmp);
        added.push(refresh({ file, bmp, rotate: 0, crop, enhance: true, preview: "" }));
      } catch {
        toast(L("Could not read this image", "यह फ़ोटो पढ़ी नहीं जा सकी"), "error");
      }
    }
    setPages((p) => {
      setSel(p.length);
      return [...p, ...added];
    });
  };

  const update = (fn: (p: Page) => Page) => setPages((ps) => ps.map((p, i) => (i === sel ? refresh(fn(p)) : p)));
  const cur = pages[sel];

  const save = async () => {
    if (!pages.length) return;
    setBusy(true);
    try {
      const out: Blob[] = [];
      for (const p of pages) {
        if (!p.bmp) out.push(p.file);
        else out.push(await toJpeg(render(p.bmp, { rotate: p.rotate, crop: p.crop, enhance: p.enhance, maxDim }), lowData ? 0.55 : 0.72));
      }
      const isPdf = out.length === 1 && out[0].type === "application/pdf";
      const size = out.reduce((a, b) => a + b.size, 0);
      await onSave(out, { fileName: isPdf ? pages[0].file.name : `${title.split(/[ /]/)[0].toLowerCase()}_${Date.now().toString().slice(-5)}.jpg`, size, mime: isPdf ? "application/pdf" : "image/jpeg" });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <input ref={cam} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Camera" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <input ref={gal} type="file" accept="image/*,application/pdf" multiple className="sr-only" aria-label="Gallery" data-testid="gallery-input" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      {!cur ? (
        <button onClick={() => cam.current?.click()} className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-blue/40 bg-sky text-navy">
          <Camera className="size-10" />
          <span className="font-semibold">{L("Tap to Capture", "फ़ोटो लेने के लिए टैप करें")}</span>
          <span className="text-xs text-muted">{L("or Choose from Gallery", "या गैलरी से चुनें")}</span>
        </button>
      ) : (
        <div className="rounded-2xl bg-slate-900 p-3">
          {cur.bmp ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cur.preview} alt={`Page ${sel + 1} preview`} className="mx-auto max-h-[45vh] rounded-lg" />
          ) : (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-white"><FileText className="size-10" />{cur.file.name}<span className="text-xs opacity-70">{fmtSize(cur.file.size)}</span></div>
          )}
          {cur.bmp ? (
            <div className="mt-3 grid grid-cols-4 gap-2 text-[11px] text-white">
              <button onClick={() => update((p) => ({ ...p, rotate: p.rotate + 90 }))} className="flex flex-col items-center gap-1 rounded-lg bg-white/10 py-2"><RotateCw className="size-4" />{L("Rotate", "घुमाएँ")}</button>
              <button onClick={() => update((p) => ({ ...p, crop: p.bmp ? detectEdges(p.bmp) : p.crop }))} className="flex flex-col items-center gap-1 rounded-lg bg-white/10 py-2"><ScanLine className="size-4" />{L("Auto edges", "किनारे")}</button>
              <button onClick={() => update((p) => ({ ...p, crop: { t: 0, r: 0, b: 0, l: 0 } }))} className="flex flex-col items-center gap-1 rounded-lg bg-white/10 py-2"><CropIcon className="size-4" />{L("No crop", "क्रॉप हटाएँ")}</button>
              <button onClick={() => update((p) => ({ ...p, enhance: !p.enhance }))} className={`flex flex-col items-center gap-1 rounded-lg py-2 ${cur.enhance ? "bg-green" : "bg-white/10"}`}><Wand2 className="size-4" />{L("Enhance", "साफ़ करें")}</button>
            </div>
          ) : null}
          {cur.bmp ? (
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-white/80">
              {(["t", "b", "l", "r"] as const).map((k) => (
                <label key={k} className="flex items-center gap-2">
                  {{ t: L("Top", "ऊपर"), b: L("Bottom", "नीचे"), l: L("Left", "बाएँ"), r: L("Right", "दाएँ") }[k]}
                  <input type="range" min={0} max={0.45} step={0.01} value={cur.crop[k]} onChange={(e) => update((p) => ({ ...p, crop: { ...p.crop, [k]: Number(e.target.value) } }))} className="flex-1 accent-green" aria-label={`Crop ${k}`} />
                </label>
              ))}
            </div>
          ) : null}
        </div>
      )}
      {pages.length ? (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {pages.map((p, i) => (
            <div key={i} className={`relative shrink-0 rounded-lg border-2 ${i === sel ? "border-green" : "border-transparent"}`}>
              <button onClick={() => setSel(i)} aria-label={`Page ${i + 1}`} className="block size-16 overflow-hidden rounded-md bg-sky">
                {p.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.preview} alt="" className="size-full object-cover" />
                ) : <FileText className="m-auto size-6 text-blue" />}
              </button>
              <button aria-label={`Remove page ${i + 1}`} onClick={() => { setPages((ps) => ps.filter((_, j) => j !== i)); setSel(0); }} className="absolute -right-1 -top-1 rounded-full bg-danger p-0.5 text-white"><Trash2 className="size-3" /></button>
            </div>
          ))}
          <button onClick={() => cam.current?.click()} className="flex size-16 shrink-0 flex-col items-center justify-center rounded-lg border-2 border-dashed border-line text-[10px] text-muted"><Plus className="size-4" />{L("Add page", "पेज जोड़ें")}</button>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Btn variant="outline" icon={ImageIcon} onClick={() => gal.current?.click()}>{L("Gallery", "गैलरी")}</Btn>
        <Btn variant="outline" icon={Camera} onClick={() => cam.current?.click()}>{L("Camera", "कैमरा")}</Btn>
      </div>
      <p className="text-center text-xs text-muted">{L("Photos are cropped and compressed on your phone before upload.", "अपलोड से पहले फ़ोटो आपके फ़ोन पर क्रॉप और कंप्रेस होती हैं।")}</p>
      <div className="grid grid-cols-2 gap-3">
        <Btn variant="ghost" onClick={onCancel}>{L("Cancel", "रद्द करें")}</Btn>
        <Btn disabled={!pages.length || busy} onClick={save}>{busy ? L("Saving…", "सहेज रहे हैं…") : `${L("Save", "सहेजें")}${pages.length > 1 ? ` (${pages.length} ${L("pages", "पेज")})` : ""}`}</Btn>
      </div>
    </div>
  );
}
