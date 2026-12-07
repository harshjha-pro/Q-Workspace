import { Input, Select } from './kit'
import { addDays, addMonths, monthStart, today, weekStart } from '../lib/dates'

export type Preset = 'week' | 'month' | 'last8' | '3m' | 'lifetime' | 'quarter' | 'custom'
export const PRESETS: Record<Preset, string> = { week: 'This Week', month: 'This Month', last8: 'Last 8 Weeks', '3m': 'Last 3 Months', quarter: 'This Quarter', lifetime: 'All time', custom: 'Custom' }

export function presetRange(p: Preset, from?: string, to?: string): [string, string] {
  const t = today()
  switch (p) {
    case 'week': return [weekStart(t), addDays(weekStart(t), 6)]
    case 'month': return [monthStart(t), t]
    case 'last8': return [addDays(weekStart(t), -49), t]
    case '3m': return [addMonths(monthStart(t), -2), t]
    case 'quarter': { const d = new Date(); const q = Math.floor(d.getMonth() / 3) * 3; const s = `${d.getFullYear()}-${String(q + 1).padStart(2, '0')}-01`; return [s, t] }
    case 'lifetime': return ['2000-01-01', t]
    default: return [from || monthStart(t), to || t]
  }
}

export function RangePicker({ preset, onPreset, from, to, onFrom, onTo, options = ['week', 'month', '3m', 'custom'] }: {
  preset: Preset; onPreset: (p: Preset) => void; from: string; to: string; onFrom: (s: string) => void; onTo: (s: string) => void; options?: Preset[]
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={preset} onChange={(e) => onPreset(e.target.value as Preset)} className="h-10 w-40">
        {options.map((o) => <option key={o} value={o}>{PRESETS[o]}</option>)}
      </Select>
      {preset === 'custom' && (
        <>
          <Input type="date" value={from} onChange={(e) => onFrom(e.target.value)} className="h-10 w-[150px]" />
          <span className="text-muted">–</span>
          <Input type="date" value={to} min={from} onChange={(e) => onTo(e.target.value)} className="h-10 w-[150px]" />
        </>
      )}
    </div>
  )
}
