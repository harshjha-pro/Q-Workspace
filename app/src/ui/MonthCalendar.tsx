import { ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import { addDays, addMonths, DOW_SHORT, fmtMonth, monthEnd, monthStart, today, weekStart } from '../lib/dates'
import { dayStatus, entriesOn, fmtH, isDateLocked, sumH } from '../lib/logic'
import type { Employee } from '../lib/types'
import { Card, cx, useStore } from './kit'

export function MonthCalendar({ emp, month, onMonth, onDay }: { emp: Employee; month: string; onMonth: (m: string) => void; onDay: (d: string) => void }) {
  useStore()
  const t = today()
  const start = weekStart(month)
  const end = monthEnd(month)
  const cells: string[] = []
  for (let d = start; d <= end || cells.length % 7; d = addDays(d, 1)) cells.push(d)
  const canPrev = monthStart(emp.join_date) < month
  return (
    <Card pad={false}>
      <div className="flex items-center justify-between px-3 py-3">
        <button disabled={!canPrev} onClick={() => onMonth(addMonths(month, -1))} className="rounded-lg p-2 hover:bg-bg disabled:opacity-30" aria-label="Previous month"><ChevronLeft size={18} /></button>
        <b className="text-[15px]">{fmtMonth(month)}</b>
        <button onClick={() => onMonth(addMonths(month, 1))} className="rounded-lg p-2 hover:bg-bg" aria-label="Next month"><ChevronRight size={18} /></button>
      </div>
      <div className="grid grid-cols-7 px-2 text-center text-[11px] font-semibold text-muted">{DOW_SHORT.map((d) => <div key={d} className="py-1">{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-1 p-2">
        {cells.map((d) => {
          const out = d.slice(0, 7) !== month.slice(0, 7)
          const st = dayStatus(emp, d, t)
          const locked = d <= t && d >= emp.join_date && isDateLocked(d)
          const h = sumH(entriesOn(emp.id, d))
          return (
            <button key={d} onClick={() => onDay(d)} disabled={d < emp.join_date}
              className={cx('relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-semibold transition disabled:cursor-default disabled:text-[#d0d5e2]',
                out && 'opacity-40',
                st === 'logged' && 'bg-emerald-50 text-emerald-800',
                st === 'missing' && 'bg-amber-50 text-amber-800',
                st === 'leave' && 'bg-blue-100 text-blue-800',
                d === t && 'ring-2 ring-navy',
                st === 'future' || st === 'neutral' ? 'hover:bg-bg' : '')}>
              {Number(d.slice(8))}
              {st === 'logged' && <span className="text-[9px] font-medium leading-none">{fmtH(h)}</span>}
              {st === 'missing' && <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-amber-400" />}
              {st === 'leave' && <span className="text-[9px] font-medium leading-none">Leave</span>}
              {locked && <Lock size={9} className="absolute right-1 top-1 text-slate-400" />}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line px-4 py-3 text-xs">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-200" /> Logged</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-200" /> Partial / Missing</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-blue-200" /> Leave</span>
        <span className="flex items-center gap-1.5"><Lock size={12} className="text-slate-500" /> Locked</span>
      </div>
    </Card>
  )
}
