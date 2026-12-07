import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, addMonths, DOW_SHORT, fmtMonth, monthEnd, monthStart, today, weekStart } from '../lib/dates'
import { cx } from './kit'

export function MiniCalendar({ selected, onToggle, disabled }: { selected: string[]; onToggle: (d: string) => void; disabled?: (d: string) => boolean }) {
  const [m, setM] = useState(monthStart(selected[0] ?? today()))
  const start = weekStart(m)
  const end = monthEnd(m)
  const cells: string[] = []
  for (let d = start; d <= end || cells.length % 7; d = addDays(d, 1)) cells.push(d)
  return (
    <div className="rounded-2xl border border-line bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => setM(addMonths(m, -1))} className="rounded-lg p-1.5 hover:bg-bg"><ChevronLeft size={16} /></button>
        <b className="text-sm">{fmtMonth(m)}</b>
        <button type="button" onClick={() => setM(addMonths(m, 1))} className="rounded-lg p-1.5 hover:bg-bg"><ChevronRight size={16} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted">{DOW_SHORT.map((d) => <div key={d}>{d.slice(0, 2)}</div>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const out = d.slice(0, 7) !== m.slice(0, 7)
          const dis = disabled?.(d) ?? false
          const on = selected.includes(d)
          return (
            <button type="button" key={d} disabled={dis} onClick={() => onToggle(d)}
              className={cx('h-9 rounded-lg text-sm font-medium transition disabled:cursor-not-allowed disabled:text-[#c3c9d8]', on ? 'bg-navy text-white' : 'hover:bg-brand-50', out && !on && 'text-[#b5bccd]', d === today() && !on && 'ring-1 ring-brand')}>
              {Number(d.slice(8))}
            </button>
          )
        })}
      </div>
    </div>
  )
}
