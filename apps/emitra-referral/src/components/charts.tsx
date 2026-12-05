"use client";

import { useState, type ReactNode } from "react";

/** Validated categorical order (dataviz validator: all checks pass on white). */
export const SERIES = ["#1e63d6", "#12a37c", "#e8890c", "#8b5cf6"] as const;

const W = 320;

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function Legend({ items }: { items: { label: string; color: string; value?: ReactNode }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full" style={{ background: i.color }} />
          {i.label}
          {i.value != null ? <span className="font-semibold text-ink">{i.value}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export interface LineSeries {
  name: string;
  values: number[];
  color?: string;
}

/** Line chart with one y-axis, crosshair + tooltip on hover/tap. */
export function LineChart({ labels, series, format = (v) => String(v), height = 150, title }: { labels: string[]; series: LineSeries[]; format?: (v: number) => string; height?: number; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const padL = 40, padR = 8, padT = 10, padB = 22;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const n = labels.length;
  const x = (i: number) => padL + (n <= 1 ? 0 : (i * (W - padL - padR)) / (n - 1));
  const y = (v: number) => padT + (1 - v / max) * (height - padT - padB);
  const ticks = [0, max / 2, max];
  const labelEvery = Math.ceil(n / 6);
  return (
    <figure className="relative" aria-label={title}>
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full touch-none" role="img" aria-label={title}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.max(0, Math.min(n - 1, Math.round(((px - padL) / (W - padL - padR)) * (n - 1)))));
        }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#e3e9f2" strokeWidth={1} />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize={9} fill="#5f6b80">{format(t)}</text>
          </g>
        ))}
        {labels.map((l, i) => (i % labelEvery === 0 || i === n - 1 ? <text key={i} x={x(i)} y={height - 6} textAnchor="middle" fontSize={9} fill="#5f6b80">{l}</text> : null))}
        {hover != null ? <line x1={x(hover)} x2={x(hover)} y1={padT} y2={height - padB} stroke="#5f6b80" strokeDasharray="3 3" strokeWidth={1} /> : null}
        {series.map((s, si) => {
          const c = s.color ?? SERIES[si];
          const d = s.values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
          return (
            <g key={s.name}>
              <path d={d} fill="none" stroke={c} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {s.values.map((v, i) => (
                <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 4.5 : n <= 12 ? 3 : 0} fill={c} stroke="#fff" strokeWidth={2} />
              ))}
            </g>
          );
        })}
      </svg>
      {hover != null ? (
        <div className="pointer-events-none absolute top-0 rounded-lg bg-navy px-2.5 py-1.5 text-xs text-white shadow" style={{ left: `${Math.min(70, (x(hover) / W) * 100)}%` }}>
          <div className="font-semibold">{labels[hover]}</div>
          {series.map((s, si) => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span className="inline-block size-2 rounded-full" style={{ background: s.color ?? SERIES[si] }} />
              {s.name}: {format(s.values[hover])}
            </div>
          ))}
        </div>
      ) : null}
      {series.length > 1 ? <Legend items={series.map((s, i) => ({ label: s.name, color: s.color ?? SERIES[i] }))} /> : null}
    </figure>
  );
}

/** Bar chart (single or grouped series), rounded data-ends, tooltip per bar. */
export function BarChart({ labels, series, format = (v) => String(v), height = 150, title, onBarClick }: { labels: string[]; series: LineSeries[]; format?: (v: number) => string; height?: number; title: string; onBarClick?: (i: number) => void }) {
  const [hover, setHover] = useState<{ i: number; s: number } | null>(null);
  const padL = 40, padR = 4, padT = 10, padB = 22;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const n = labels.length;
  const slot = (W - padL - padR) / Math.max(1, n);
  const gap = 2;
  const bw = Math.max(3, Math.min(22, (slot * 0.7 - gap * (series.length - 1)) / series.length));
  const y = (v: number) => padT + (1 - v / max) * (height - padT - padB);
  const base = height - padB;
  const labelEvery = Math.ceil(n / 8);
  return (
    <figure className="relative" aria-label={title}>
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={title} onPointerLeave={() => setHover(null)}>
        {[0, max / 2, max].map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#e3e9f2" />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize={9} fill="#5f6b80">{format(t)}</text>
          </g>
        ))}
        {labels.map((l, i) => {
          const groupW = bw * series.length + gap * (series.length - 1);
          const x0 = padL + i * slot + (slot - groupW) / 2;
          return (
            <g key={i}>
              {series.map((s, si) => {
                const v = s.values[i] ?? 0;
                const top = y(v);
                const h = Math.max(0, base - top);
                const r = Math.min(4, bw / 2, h);
                const bx = x0 + si * (bw + gap);
                const d = `M${bx},${base} V${top + r} Q${bx},${top} ${bx + r},${top} H${bx + bw - r} Q${bx + bw},${top} ${bx + bw},${top + r} V${base} Z`;
                return (
                  <path key={si} d={h > 0 ? d : `M${bx},${base}h${bw}`} fill={s.color ?? SERIES[si]} opacity={hover && (hover.i !== i || hover.s !== si) ? 0.55 : 1}
                    onPointerEnter={() => setHover({ i, s: si })} onClick={() => onBarClick?.(i)} style={{ cursor: onBarClick ? "pointer" : undefined }} />
                );
              })}
              {/* larger invisible hit target */}
              <rect x={padL + i * slot} y={padT} width={slot} height={base - padT} fill="transparent" onPointerEnter={() => setHover({ i, s: hover?.i === i ? hover.s : 0 })} onClick={() => onBarClick?.(i)} />
              {i % labelEvery === 0 ? <text x={padL + i * slot + slot / 2} y={height - 6} textAnchor="middle" fontSize={9} fill="#5f6b80">{l}</text> : null}
            </g>
          );
        })}
      </svg>
      {hover ? (
        <div className="pointer-events-none absolute top-0 rounded-lg bg-navy px-2.5 py-1.5 text-xs text-white shadow" style={{ left: `${Math.min(68, ((padL + hover.i * slot) / W) * 100)}%` }}>
          <div className="font-semibold">{labels[hover.i]}</div>
          {series.map((s, si) => (
            <div key={s.name}>{s.name}: {format(s.values[hover.i] ?? 0)}</div>
          ))}
        </div>
      ) : null}
      {series.length > 1 ? <Legend items={series.map((s, i) => ({ label: s.name, color: s.color ?? SERIES[i] }))} /> : null}
    </figure>
  );
}

/** Donut with centre total; legend carries labels + values (identity never colour-only). */
export function Donut({ segments, centre, sub, title }: { segments: { label: string; value: number; color: string }[]; centre: ReactNode; sub?: ReactNode; title: string }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <figure className="flex items-center gap-4" aria-label={title}>
      <svg viewBox="0 0 140 140" className="size-36 shrink-0" role="img" aria-label={title}>
        <circle cx={70} cy={70} r={R} fill="none" stroke="#eef2f7" strokeWidth={18} />
        {segments.map((s) => {
          const len = (s.value / total) * C;
          const el = (
            <circle key={s.label} cx={70} cy={70} r={R} fill="none" stroke={s.color} strokeWidth={18}
              strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)">
              <title>{`${s.label}: ${s.value} (${Math.round((s.value / total) * 100)}%)`}</title>
            </circle>
          );
          acc += len;
          return el;
        })}
        <text x={70} y={70} textAnchor="middle" fontSize={22} fontWeight={700} fill="#13203a">{centre}</text>
        {sub ? <text x={70} y={88} textAnchor="middle" fontSize={11} fill="#5f6b80">{sub}</text> : null}
      </svg>
      <ul className="flex-1 space-y-2 text-sm">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="flex-1 text-ink">{s.label}</span>
            <span className="font-semibold">{s.value}</span>
            <span className="w-10 text-right text-xs text-muted">{Math.round((s.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Horizontal bars for ranked lists. */
export function HBars({ items, format = (v) => String(v), color = SERIES[0] }: { items: { label: string; value: number; sub?: string }[]; format?: (v: number) => string; color?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between text-sm">
            <span className="text-ink">{i.label}</span>
            <span className="font-semibold">{format(i.value)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </div>
          {i.sub ? <div className="mt-0.5 text-xs text-muted">{i.sub}</div> : null}
        </li>
      ))}
    </ul>
  );
}

/** Accessible table view for any chart's data. */
export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-xs font-medium text-blue">View as table</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr>{head.map((h) => <th key={h} className="border-b border-line py-1.5 pr-2 font-semibold text-muted">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-line py-1.5 pr-2">{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
