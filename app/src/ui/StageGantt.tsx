import type { ReactNode } from 'react'
import { CheckCircle2, Circle, CircleDot } from 'lucide-react'
import { Card, cx } from './kit'
import { addDays, daysBetween, fmtDate, today } from '../lib/dates'
import { fmtH, healthOf, HEALTH_COLORS, projectStageDays, projectUsed, sumH, templateStages, type Health } from '../lib/logic'
import type { Project, WorkEntry } from '../lib/types'

export const DELAYED = '#dc2626'
export function ganttColor(p: Project, used = projectUsed(p.id)) {
  const h = healthOf(p, used)
  if (h !== 'Completed' && p.end_date && today() > p.end_date) return DELAYED
  return HEALTH_COLORS[h]
}

export function LegendRow() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {(['On Track', 'At Risk', 'Over Budget', 'Completed'] as Health[]).map((h) => <span key={h} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: HEALTH_COLORS[h] }} />{h === 'Over Budget' ? 'Over Budget / Delayed' : h}</span>)}
      <span className="flex items-center gap-1.5"><span className="h-1.5 w-4 rounded bg-ink/60" /> Actual</span>
    </div>
  )
}

export function Axis({ from, to, W }: { from: string; to: string; W: number }) {
  const total = daysBetween(from, to) + 1
  const ticks: string[] = []
  for (let d = from; d <= to; d = addDays(d, total > 120 ? 14 : 7)) ticks.push(d)
  const t = today()
  return (
    <div className="relative h-6 border-b border-line text-[10px] text-muted" style={{ width: W }}>
      {ticks.map((d) => <span key={d} className="absolute top-1" style={{ left: (daysBetween(from, d) / total) * W }}>{fmtDate(d)}</span>)}
      {t >= from && t <= to && <span className="absolute -bottom-px h-2 w-0.5 bg-red-500" style={{ left: (daysBetween(from, t) / total) * W }} />}
    </div>
  )
}

export type StageStatus = 'Completed' | 'In Progress' | 'Pending'
export interface StageRow { name: string; days: number | null; ps: string | null; pe: string | null; as: string | null; ae: string | null; hours: number; status: StageStatus; completedOn: string | null }

/** Planned stage windows run back-to-back from the project start; actuals come from logged entries. */
export function computeStages(p: Project, entries: WorkEntry[]): StageRow[] {
  let cursor = p.start_date
  return templateStages(p).map((s) => {
    const days = projectStageDays(p, s.name)
    const ps = cursor && days != null ? cursor : null
    const pe = ps && days != null ? addDays(ps, Math.max(1, days) - 1) : null
    if (pe) cursor = addDays(pe, 1)
    const se = entries.filter((e) => e.stage === s.name)
    const ds = se.map((e) => e.date).sort()
    const doneDates = se.filter((e) => e.stage_completed).map((e) => e.date).sort()
    return { name: s.name, days: days ?? null, ps, pe, as: ds[0] ?? null, ae: ds[ds.length - 1] ?? null, hours: sumH(se), status: doneDates.length ? 'Completed' : se.length ? 'In Progress' : 'Pending', completedOn: doneDates[0] ?? null }
  })
}

export function StageTimeline({ project: p, stages, onStage, W = 560 }: { project: Project; stages: StageRow[]; onStage?: (name: string) => void; W?: number }) {
  const c = ganttColor(p)
  const dates = [p.start_date, p.end_date, ...stages.flatMap((s) => [s.ps, s.pe, s.as, s.ae])].filter(Boolean).sort() as string[]
  const from = dates.length ? dates[0] : today()
  const to = dates.length ? dates[dates.length - 1] : addDays(today(), 30)
  const total = daysBetween(from, to) + 1
  const x = (d: string) => (daysBetween(from, d) / total) * W
  const t = today()
  return (
    <>
      <div className="mb-3"><LegendRow /></div>
      <Card pad={false} className="overflow-hidden">
        <div className="scroll-thin overflow-x-auto">
          <div className="flex" style={{ minWidth: W + 130 }}>
            <div className="sticky left-0 z-10 w-[130px] shrink-0 border-r border-line bg-white">
              <div className="h-6 border-b border-line" />
              {stages.map((s) => <button key={s.name} onClick={() => onStage?.(s.name)} className="block h-12 w-full truncate border-b border-line px-3 text-left text-[13px] font-semibold">{s.name}</button>)}
            </div>
            <div className="relative">
              <Axis from={from} to={to} W={W} />
              {t >= from && t <= to && <div className="pointer-events-none absolute bottom-0 top-6 w-px bg-red-400/50" style={{ left: x(t) }} />}
              {stages.map((s) => {
                const sc = s.status === 'Completed' ? HEALTH_COLORS.Completed : c
                return (
                  <button key={s.name} onClick={() => onStage?.(s.name)} className="relative block h-12 border-b border-line" style={{ width: W }}>
                    {s.ps && s.pe ? (
                      <div className="absolute top-2.5 h-4 rounded-full" style={{ left: x(s.ps), width: Math.max(4, x(addDays(s.pe, 1)) - x(s.ps)), background: sc + '40', border: `1.5px solid ${sc}` }} />
                    ) : (
                      <span className="absolute left-2 top-2.5 text-[11px] italic text-muted">Duration not set</span>
                    )}
                    {s.as && s.ae && <div className="absolute top-8 h-1.5 rounded-full bg-ink/60" style={{ left: x(s.as), width: Math.max(3, x(addDays(s.ae, 1)) - x(s.as)) }} title={`Actual ${fmtDate(s.as)} – ${fmtDate(s.ae)} · ${fmtH(s.hours)}`} />}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </Card>
    </>
  )
}

export function StageIcon({ status, size = 22 }: { status: StageStatus; size?: number }) {
  return status === 'Completed' ? <CheckCircle2 size={size} className="shrink-0 text-emerald-500" /> : status === 'In Progress' ? <CircleDot size={size} className="shrink-0 text-brand" /> : <Circle size={size} className="shrink-0 text-[#c3c9d8]" />
}

export function StageList({ stages, onStage, extra }: { stages: StageRow[]; onStage?: (name: string) => void; extra?: (s: StageRow) => ReactNode }) {
  return (
    <Card>
      {stages.map((s, i) => (
        <button key={s.name} onClick={() => onStage?.(s.name)} className="flex w-full items-start gap-3 text-left">
          <div className="flex flex-col items-center">
            <StageIcon status={s.status} />
            {i < stages.length - 1 && <span className="my-1 h-8 w-px bg-line" />}
          </div>
          <div className="pb-2">
            <div className="text-sm font-semibold">{s.name}</div>
            <div className={cx('text-xs', s.status === 'Completed' ? 'text-emerald-600' : s.status === 'In Progress' ? 'text-brand' : 'text-muted')}>{s.status}{s.hours ? ` · ${fmtH(s.hours)}` : ''}</div>
            <div className="text-[11px] text-muted">Planned: {s.ps ? `${fmtDate(s.ps)} – ${fmtDate(s.pe)}` : 'Duration not set'}{s.as ? ` · Actual: ${fmtDate(s.as)} – ${fmtDate(s.ae)}` : ''}</div>
            {extra?.(s)}
          </div>
        </button>
      ))}
    </Card>
  )
}
