"use client";

import { useRef, useState, type ReactNode } from "react";
import { toPng } from "html-to-image";
import { ArrowDown, ArrowRight, Download, Maximize2, X } from "lucide-react";
import { Icon } from "@/components/icon";
import { tintClass } from "@/components/ui";
import { cn } from "@/lib/format";
import type { ConceptMap, MindMap, ProcessDiagram, Tint } from "@/lib/types";
import { useUI } from "@/lib/store";

// Diagrams and charts are drawn from editor-entered data (never uploaded images), so they
// stay sharp, follow dark mode, expand to full screen and export as images.

export async function downloadNode(node: HTMLElement | null, filename: string) {
  if (!node) return false;
  const bg = getComputedStyle(document.body).backgroundColor;
  const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true, backgroundColor: bg });
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
  return true;
}

/** Wraps a visual with "Save as Image" and an optional full-screen view. */
export function VisualFrame({ title, filename, children, expandable = true, saveLabel = "Save as Image", footer, icon }: { title: string; filename: string; children: ReactNode; expandable?: boolean; saveLabel?: string | null; footer?: ReactNode; icon?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const toast = useUI((s) => s.toast);
  return (
    <section className="rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)]">
      <div ref={ref} className="bg-surface">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            {icon}
            {title}
          </h3>
          {expandable && (
            <button type="button" aria-label={`Expand ${title}`} onClick={() => setFull(true)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-3">
              <Maximize2 className="h-5 w-5" />
            </button>
          )}
        </div>
        {children}
        {footer}
      </div>
      {saveLabel && (
        <button
          type="button"
          onClick={async () => {
            try {
              await downloadNode(ref.current, filename);
              toast("Image saved");
            } catch {
              toast("Could not save the image");
            }
          }}
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-soft font-semibold text-brand"
        >
          <Download className="h-5 w-5" /> {saveLabel}
        </button>
      )}
      {full && (
        <div className="fixed inset-0 z-[60] mx-auto flex max-w-[480px] flex-col bg-surface" role="dialog" aria-modal="true" aria-label={title}>
          <div className="pt-safe flex h-14 items-center justify-between border-b border-border px-4">
            <p className="font-bold">{title}</p>
            <button type="button" aria-label="Close" onClick={() => setFull(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-3">
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="flex flex-1 items-center overflow-auto p-4">
            <div className="w-full origin-center scale-[1.08]">{children}</div>
          </div>
        </div>
      )}
    </section>
  );
}

const lineColor: Record<Tint, string> = {
  blue: "var(--tint-blue-fg)",
  green: "var(--tint-green-fg)",
  pink: "var(--tint-pink-fg)",
  purple: "var(--tint-purple-fg)",
  orange: "var(--tint-orange-fg)",
  teal: "var(--tint-teal-fg)",
  amber: "var(--tint-amber-fg)",
};

export function MindMapView({ map }: { map: MindMap }) {
  const n = map.nodes.length;
  const pos = map.nodes.map((_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n - Math.PI / n;
    return { x: 50 + 36 * Math.cos(a), y: 50 + 37 * Math.sin(a) };
  });
  return (
    <div className="relative mx-auto aspect-[1.15] w-full max-w-sm">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        {pos.map((p, i) => (
          <line key={i} x1="50" y1="50" x2={p.x} y2={p.y} stroke={lineColor[map.nodes[i].tint]} strokeWidth="0.8" />
        ))}
      </svg>
      <div className="absolute left-1/2 top-1/2 flex h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-navy p-2 text-center text-sm font-bold leading-tight text-white shadow-lg">
        <Icon name="lightbulb" className="mb-0.5 h-5 w-5 text-[#ffd25a]" />
        {map.center}
      </div>
      {map.nodes.map((node, i) => (
        <div
          key={node.label}
          className={cn("absolute flex w-[30%] -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-[1.6rem] px-2 py-2 text-center text-xs font-semibold leading-tight shadow-sm", tintClass[node.tint])}
          style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%` }}
        >
          <Icon name={node.icon} className="mb-0.5 h-4.5 w-4.5" />
          <span className="text-text">{node.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ConceptMapView({ map }: { map: ConceptMap }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="rounded-lg bg-navy px-5 py-2 font-bold text-white">{map.root}</span>
      <ArrowDown className="h-5 w-5 text-brand" />
      <div className="grid w-full grid-cols-3 gap-2 rounded-2xl border-2 border-dashed border-brand/30 p-2">
        {map.children.map((c) => (
          <span key={c} className="rounded-lg bg-brand-soft px-2 py-2 text-center text-sm font-semibold text-text">
            {c}
          </span>
        ))}
      </div>
      <ArrowDown className="h-5 w-5 text-brand" />
      <span className={cn("rounded-lg px-5 py-2 font-semibold", tintClass.purple)}>
        <span className="text-text">{map.result}</span>
      </span>
    </div>
  );
}

export function ProcessView({ process }: { process: ProcessDiagram }) {
  return (
    <ol className="flex items-start justify-between gap-1">
      {process.steps.map((s, i) => (
        <li key={s} className="flex flex-1 items-start">
          <div className="flex flex-1 flex-col items-center gap-2">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">{i + 1}</span>
            <span className="text-center text-sm font-medium">{s}</span>
          </div>
          {i < process.steps.length - 1 && <ArrowRight className="mt-3 h-5 w-5 shrink-0 text-muted" />}
        </li>
      ))}
    </ol>
  );
}

export function WordCloud({ title, words }: { title: string; words: { word: string; weight: 1 | 2 | 3; tint: Tint }[] }) {
  const half = Math.ceil(words.length / 2);
  const before = words.slice(0, half);
  const after = words.slice(half);
  const pill = (w: (typeof words)[number]) => (
    <span
      key={w.word}
      className={cn("rounded-full px-4 py-1.5 font-bold", tintClass[w.tint], w.weight === 3 ? "text-xl" : w.weight === 2 ? "text-lg" : "text-[0.95rem]")}
    >
      {w.word}
    </span>
  );
  return (
    <div className="relative flex flex-col items-center gap-3 rounded-3xl bg-[radial-gradient(circle,var(--brand-soft),transparent_70%)] py-4">
      <div className="flex flex-wrap justify-center gap-2.5">{before.map(pill)}</div>
      <p className="max-w-[16rem] text-center text-[2.6rem] font-black leading-[1.05] tracking-tight text-brand">{title}</p>
      <div className="flex flex-wrap justify-center gap-2.5">{after.map(pill)}</div>
    </div>
  );
}

export function Donut({ value, suffix = "%" }: { value: number; suffix?: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--brand)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-3xl font-extrabold">
        {value}
        {suffix}
      </span>
    </div>
  );
}

export function Bars({ data, unit = "%" }: { data: { label: string; value: number }[]; unit?: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex h-44 items-end justify-around gap-4 border-b border-border px-2" role="img" aria-label={data.map((d) => `${d.label} ${d.value}${unit}`).join(", ")}>
      {data.map((d) => (
        <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end">
          <span className="mb-1 text-sm font-bold">
            {d.value}
            {unit}
          </span>
          <div className="w-full max-w-14 rounded-t-md bg-brand" style={{ height: `${(d.value / max) * 75}%` }} />
        </div>
      ))}
    </div>
  );
}

export function BarLabels({ data }: { data: { label: string }[] }) {
  return (
    <div className="mt-2 flex justify-around gap-4 px-2">
      {data.map((d) => (
        <span key={d.label} className="flex-1 text-center text-xs font-medium text-muted">
          {d.label}
        </span>
      ))}
    </div>
  );
}

export function TrendLine({ points }: { points: number[] }) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const xy = points.map((p, i) => [5 + (i * 90) / (points.length - 1), 85 - ((p - min) / (max - min || 1)) * 70]);
  return (
    <svg viewBox="0 0 100 100" className="h-28 w-full" aria-hidden>
      {[25, 50, 75].map((y) => (
        <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="var(--border)" strokeWidth="0.5" />
      ))}
      <polyline points={xy.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" />
      {xy.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.4" fill="var(--brand)" />
      ))}
    </svg>
  );
}

/** Weekly activity bars on the My Space dashboard. */
export function WeekBars({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(...values, 1);
  return (
    <div>
      <div className="flex h-24 items-end justify-between gap-3 px-1">
        {values.map((v, i) => (
          <div key={i} className="flex h-full flex-1 items-end justify-center">
            <div className="w-full max-w-4 rounded-t bg-brand" style={{ height: `${Math.max(6, (v / max) * 100)}%` }} title={`${labels[i]}: ${v} min`} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between gap-3 px-1 text-[11px] text-muted">
        {labels.map((l) => (
          <span key={l} className="flex-1 text-center">
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}
