import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Copy, Lock, Info as InfoIcon, Check } from 'lucide-react'
import { Button, Card, Field, Info, Modal, Page, Select, Toggle, cx, run, toast, useStore } from '../../ui/kit'
import { currentUser, deleteOwnEntry, saveOwnEntry } from '../../lib/actions'
import { addDays, daysBetween, DOW_SHORT, fmtDate, fmtDay, today, weekDays, weekStart } from '../../lib/dates'
import { assignedProjects, entriesOf, fmtH, isWeekLocked, lockAt, settings, sumH, templateStages } from '../../lib/logic'
import { INTERNAL_CATEGORIES, type WorkEntry } from '../../lib/types'

type RowKey = { sel: string; stage: string }
const keyOf = (r: RowKey) => `${r.sel}|${r.stage}`
const entryKey = (e: WorkEntry) => keyOf({ sel: e.project_id ? `p:${e.project_id}` : `c:${e.category}`, stage: e.stage ?? '' })
const OPTIONS = Array.from({ length: 33 }, (_, i) => i / 4)

export default function WeekView() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const ws = weekStart(sp.get('w') ?? today())
  const [weekend, setWeekend] = useState(settings().show_weekend)
  const [extra, setExtra] = useState<RowKey[]>([])
  const [addOpen, setAddOpen] = useState(false)
  const [copyOpen, setCopyOpen] = useState(sp.get('copy') === '1')
  useEffect(() => setExtra([]), [ws])

  const days = weekDays(ws, weekend)
  const locked = isWeekLocked(ws)
  const t = today()
  const entries = entriesOf(u.id, ws, addDays(ws, 6))
  const rows = useMemo(() => {
    const m = new Map<string, RowKey>()
    for (const e of [...entries].sort((a, b) => (a.project_id ?? 'z').localeCompare(b.project_id ?? 'z'))) m.set(entryKey(e), { sel: e.project_id ? `p:${e.project_id}` : `c:${e.category}`, stage: e.stage ?? '' })
    for (const r of extra) m.set(keyOf(r), r)
    return Array.from(m.values())
  }, [entries, extra])

  const go = (n: number) => setSp({ w: addDays(ws, n * 7) })
  const label = (r: RowKey) => (r.sel.startsWith('p:') ? store.get('projects', r.sel.slice(2))?.name ?? 'Project' : r.sel.slice(2))

  const setCell = (r: RowKey, d: string, val: number) => {
    const es = entries.filter((e) => e.date === d && entryKey(e) === keyOf(r))
    run(() => {
      if (es.length === 1) {
        if (val === 0) deleteOwnEntry(es[0].id)
        else saveOwnEntry({ ...es[0], hours: val }, es[0].id)
      } else if (es.length === 0 && val > 0) {
        const isP = r.sel.startsWith('p:')
        saveOwnEntry({ date: d, project_id: isP ? r.sel.slice(2) : null, category: isP ? null : r.sel.slice(2), stage: isP ? r.stage : null, hours: val, description: '', location: u.default_location, deliverable: '', stage_completed: false })
      }
    })
  }

  const total = sumH(entries.filter((e) => days.includes(e.date)))

  return (
    <Page title="Week View" subtitle="Project × Stage grid — changes save automatically" actions={<Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => nav('/add')}>Add Work</Button>}>
      <Card className="mb-3" pad={false}>
        <div className="flex items-center justify-between px-3 py-2.5">
          <button onClick={() => go(-1)} className="rounded-lg p-2 hover:bg-bg" aria-label="Previous week"><ChevronLeft size={18} /></button>
          <div className="text-center">
            <div className="text-sm font-bold">{fmtDay(days[0])} – {fmtDay(days[days.length - 1])}</div>
            <div className="text-[11px] text-muted">{locked ? <span className="inline-flex items-center gap-1"><Lock size={11} /> Locked</span> : `Locks ${lockAt(ws).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`}</div>
          </div>
          <button onClick={() => go(1)} className="rounded-lg p-2 hover:bg-bg" aria-label="Next week"><ChevronRight size={18} /></button>
        </div>
      </Card>

      {locked && (
        <div className="mb-3"><Info tone="amber" icon={<Lock size={15} className="mt-0.5 shrink-0" />}>This week is locked. Tap a day to request a correction.</Info></div>
      )}

      <Card pad={false} className="overflow-hidden">
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="bg-bg text-[11px] text-muted">
                <th className="sticky left-0 z-10 w-[130px] bg-bg px-3 py-2 text-left font-semibold">Project / Stage</th>
                {days.map((d) => (
                  <th key={d} className={cx('px-1 py-2 text-center font-semibold', d > t && 'opacity-50', d === t && 'text-brand')}>
                    <button onClick={() => nav(`/day/${d}`)}>{DOW_SHORT[days.indexOf(d) % 7]}<br /><span className="text-[13px] text-ink">{Number(d.slice(8))}</span></button>
                  </th>
                ))}
                <th className="px-2 py-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={days.length + 2} className="px-3 py-8 text-center text-sm text-muted">No work logged this week yet. Add a project row to start.</td></tr>
              )}
              {rows.map((r) => {
                const rowEntries = entries.filter((e) => entryKey(e) === keyOf(r) && days.includes(e.date))
                return (
                  <tr key={keyOf(r)} className="border-t border-line">
                    <td className="sticky left-0 z-10 bg-white px-3 py-2">
                      <div className="max-w-[118px] truncate text-[13px] font-semibold">{label(r)}</div>
                      <div className="text-[11px] text-muted">{r.stage || 'Internal'}</div>
                    </td>
                    {days.map((d) => {
                      const es = rowEntries.filter((e) => e.date === d)
                      const v = sumH(es)
                      const cellLocked = locked || d < u.join_date
                      const pending = es.some((e) => store.isPending('entries', e.id))
                      return (
                        <td key={d} className={cx('px-0.5 py-1.5 text-center', d > t && 'opacity-55')}>
                          {cellLocked || es.length > 1 ? (
                            <button onClick={() => nav(`/day/${d}`)} className={cx('h-9 w-full min-w-11 rounded-lg text-[13px] font-semibold', v ? 'bg-brand-50 text-navy' : 'text-[#b5bccd]')} title={cellLocked ? 'Locked — tap to request correction' : 'Several entries — edit in Day Detail'}>
                              {v ? fmtH(v) : '–'}
                            </button>
                          ) : (
                            <select aria-label={`${label(r)} ${d}`} value={v} onChange={(e) => setCell(r, d, Number(e.target.value))}
                              className={cx('h-9 w-full min-w-11 cursor-pointer appearance-none rounded-lg border text-center text-[13px] font-semibold outline-none focus:ring-2 focus:ring-brand/20', v ? 'border-brand-100 bg-brand-50 text-navy' : 'border-dashed border-line bg-white text-[#b5bccd]', pending && 'ring-1 ring-orange-300')}>
                              {OPTIONS.map((o) => <option key={o} value={o}>{o ? `${o}h` : '–'}</option>)}
                            </select>
                          )}
                        </td>
                      )
                    })}
                    <td className="px-2 text-right text-[13px] font-bold">{fmtH(sumH(rowEntries))}</td>
                  </tr>
                )
              })}
              <tr className="border-t-2 border-line bg-bg/60 text-[12px]">
                <td className="sticky left-0 z-10 bg-[#f8f9fc] px-3 py-2 font-semibold text-muted">Day total</td>
                {days.map((d) => <td key={d} className="text-center font-semibold">{fmtH(sumH(entries.filter((e) => e.date === d)))}</td>)}
                <td className="px-2 text-right font-bold">{fmtH(total)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-3 flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3">
        <span className="text-[15px] font-semibold">Weekly Total</span>
        <span className="text-2xl font-bold text-navy">{fmtH(total)}</span>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-muted">Show weekend</span>
        <Toggle checked={weekend} onChange={setWeekend} />
      </div>

      {!locked && <Button variant="outline" block className="mt-3" icon={<Plus size={16} />} onClick={() => setAddOpen(true)}>Add Project Row</Button>}

      <div className="mt-3"><Info icon={<InfoIcon size={15} className="mt-0.5 shrink-0" />}>You can log flexible hours. No need for 8 hours a day.</Info></div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button variant="outline" icon={<Copy size={15} />} disabled={locked} onClick={() => setCopyOpen(true)}>Copy Week</Button>
        <Button icon={<Check size={15} />} onClick={() => toast(store.status.mode === 'cloud' && !store.status.online ? 'Saved on device · Pending Sync' : 'Week saved')}>Save Week</Button>
      </div>

      <AddRowModal open={addOpen} onClose={() => setAddOpen(false)} onAdd={(r) => { setExtra((x) => [...x, r]); setAddOpen(false) }} />
      <CopyWeekModal open={copyOpen} onClose={() => { setCopyOpen(false); if (sp.get('copy')) setSp({ w: ws }) }} target={ws} />
    </Page>
  )
}

function AddRowModal({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (r: RowKey) => void }) {
  const store = useStore()
  const u = currentUser()!
  const [sel, setSel] = useState('')
  const [stage, setStage] = useState('')
  const p = sel.startsWith('p:') ? store.get('projects', sel.slice(2)) : undefined
  return (
    <Modal open={open} onClose={onClose} title="Add project row"
      footer={<Button block disabled={!sel || (sel.startsWith('p:') && !stage)} onClick={() => { onAdd({ sel, stage: p ? stage : '' }); setSel(''); setStage('') }}>Add Row</Button>}>
      <div className="space-y-3">
        <Field label="Project" required>
          <Select value={sel} onChange={(e) => { setSel(e.target.value); setStage('') }}>
            <option value="">Select project or category</option>
            <optgroup label="Your projects">{assignedProjects(u.id).map((x) => <option key={x.id} value={`p:${x.id}`}>{x.code} — {x.name}</option>)}</optgroup>
            <optgroup label="Internal">{INTERNAL_CATEGORIES.map((c) => <option key={c} value={`c:${c}`}>{c}</option>)}</optgroup>
          </Select>
        </Field>
        {p && (
          <Field label="Stage" required>
            <Select value={stage} onChange={(e) => setStage(e.target.value)}>
              <option value="">Select stage</option>
              {templateStages(p).map((s) => <option key={s.name}>{s.name}</option>)}
            </Select>
          </Field>
        )}
      </div>
    </Modal>
  )
}

function CopyWeekModal({ open, onClose, target }: { open: boolean; onClose: () => void; target: string }) {
  const u = currentUser()!
  const weeks = [1, 2, 3, 4].map((n) => addDays(target, -7 * n))
  const doCopy = (src: string) => {
    const srcEntries = entriesOf(u.id, src, addDays(src, 6))
    const existing = entriesOf(u.id, target, addDays(target, 6))
    const assigned = new Set(assignedProjects(u.id).map((p) => p.id))
    let n = 0, skipped = 0
    run(() => {
      for (const e of srcEntries) {
        const dd = addDays(target, daysBetween(src, e.date))
        if (dd < u.join_date || (e.project_id && !assigned.has(e.project_id)) || existing.some((x) => x.date === dd && entryKey(x) === entryKey(e))) { skipped++; continue }
        saveOwnEntry({ date: dd, project_id: e.project_id, category: e.category, stage: e.stage, hours: e.hours, description: e.description, location: e.location, deliverable: '', stage_completed: false })
        n++
      }
    })
    toast(n ? `Copied ${n} entr${n === 1 ? 'y' : 'ies'} — adjust as needed${skipped ? ` (${skipped} skipped)` : ''}` : 'Nothing new to copy from that week', n ? 'ok' : 'warn')
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Copy Week">
      <p className="mb-3 text-sm text-muted">Pick a previous week to pull into the week of {fmtDate(target, true)}. Cells that already have time are kept.</p>
      {weeks.map((w) => {
        const es = entriesOf(u.id, w, addDays(w, 6))
        return (
          <button key={w} disabled={!es.length} onClick={() => doCopy(w)} className="flex w-full items-center justify-between border-b border-line py-3 text-left text-sm last:border-0 disabled:opacity-40">
            <span><b>{fmtDate(w)} – {fmtDate(addDays(w, 4))}</b><span className="block text-xs text-muted">{es.length} entries</span></span>
            <b>{fmtH(sumH(es))}</b>
          </button>
        )
      })}
    </Modal>
  )
}
