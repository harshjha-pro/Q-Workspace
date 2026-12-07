import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Copy, Minus, Plus, Trash2, Lock, MapPin, AlertTriangle, CalendarRange, Info as InfoIcon } from 'lucide-react'
import { Button, Card, Field, Info, Input, Modal, Page, Segmented, Select, Tabs, Textarea, Toggle, cx, run, toast, useStore } from '../../ui/kit'
import { MiniCalendar } from '../../ui/MiniCalendar'
import { currentUser, saveOwnEntry } from '../../lib/actions'
import { addDays, fmtDate, fmtDay, fmtLongDay, today } from '../../lib/dates'
import { assignedProjects, entriesOf, entriesOn, fmtH, isDateLocked, projectLabel, projectUsed, settings, sumH, templateStages } from '../../lib/logic'
import { INTERNAL_CATEGORIES, type WorkEntry } from '../../lib/types'

const CHIPS = ['UI changes', 'Client revision', 'Bug fixing', 'Research', 'Meeting', 'Testing', 'Deployment']
type Mode = 'Today' | 'Yesterday' | 'Select Date' | 'Multiple Dates'
interface RowState { key: string; sel: string; stage: string; hours: number; minutes: number; description: string; deliverable: string; stage_completed: boolean }

let k = 0
const blank = (): RowState => ({ key: String(++k), sel: '', stage: '', hours: 0, minutes: 0, description: '', deliverable: '', stage_completed: false })
const fromEntry = (e: WorkEntry): RowState => ({
  key: String(++k), sel: e.project_id ? `p:${e.project_id}` : `c:${e.category}`, stage: e.stage ?? '', hours: Math.floor(e.hours),
  minutes: Math.round((e.hours % 1) * 60), description: e.description, deliverable: e.deliverable, stage_completed: false,
})

export default function AddWork() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const editId = sp.get('edit')
  const editing = editId ? store.get('entries', editId) : undefined
  const t = today()

  const init = useMemo(() => {
    const d = sp.get('date') ?? editing?.date
    let rows: RowState[] = [blank()]
    if (editing) rows = [{ ...fromEntry(editing), stage_completed: editing.stage_completed }]
    else if (sp.get('copy')) {
      const e = store.get('entries', sp.get('copy'))
      if (e) rows = [fromEntry(e)]
    } else if (sp.get('copyDay')) {
      const es = entriesOn(u.id, sp.get('copyDay')!)
      if (es.length) rows = es.map(fromEntry)
    } else if (sp.get('project') && assignedProjects(u.id).some((p) => p.id === sp.get('project'))) {
      rows = [{ ...blank(), sel: `p:${sp.get('project')}` }]
    }
    const mode: Mode = !d || d === t ? 'Today' : d === addDays(t, -1) ? 'Yesterday' : 'Select Date'
    return { mode, date: d ?? t, rows }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [mode, setMode] = useState<Mode>(init.mode)
  const [date, setDate] = useState(init.date)
  const [dates, setDates] = useState<string[]>([])
  const [rows, setRows] = useState<RowState[]>(init.rows)
  const [location, setLocation] = useState(editing?.location ?? u.default_location)
  const [copyOpen, setCopyOpen] = useState(false)

  const projects = assignedProjects(u.id)
  const targetDates = mode === 'Today' ? [t] : mode === 'Yesterday' ? [addDays(t, -1)] : mode === 'Select Date' ? [date] : dates
  const lockedDates = targetDates.filter((d) => isDateLocked(d))
  const beforeJoin = targetDates.some((d) => d < u.join_date)
  const single = targetDates.length === 1 ? targetDates[0] : null
  const existing = single ? entriesOn(u.id, single).filter((e) => e.id !== editId) : []
  const rowHours = (r: RowState) => r.hours + r.minutes / 60
  const dayTotal = sumH(existing) + rows.reduce((a, r) => a + rowHours(r), 0)
  const locs = settings().locations

  const upd = (key: string, patch: Partial<RowState>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  const save = () => {
    if (!targetDates.length) return toast('Select at least one date.', 'err')
    const inputs = rows.filter((r) => r.sel || rowHours(r) > 0)
    if (!inputs.length) return toast('Select a project and enter time.', 'err')
    let count = 0
    const ok = run(() => {
      for (const r of inputs) {
        if (!r.sel) throw new Error('Select a project or category for every row.')
        if (rowHours(r) > 8) throw new Error('A single entry can be at most 8 hours.')
      }
      for (const d of targetDates) for (const r of inputs) {
        const isP = r.sel.startsWith('p:')
        saveOwnEntry({
          date: d, project_id: isP ? r.sel.slice(2) : null, category: isP ? null : r.sel.slice(2), stage: isP ? r.stage : null,
          hours: rowHours(r), description: r.description.trim(), location, deliverable: r.deliverable.trim(), stage_completed: isP && r.stage_completed,
        }, editId ?? undefined)
        count++
      }
    })
    if (!ok) return
    const offline = store.status.mode === 'cloud' && !store.status.online
    toast(`${editId ? 'Entry updated' : `${count} entr${count === 1 ? 'y' : 'ies'} saved`}${offline ? ' · Pending Sync' : ''}`)
    nav(single ? `/day/${single}` : '/calendar', { replace: true })
  }

  return (
    <Page title={editId ? 'Edit Work Entry' : 'Add Work Entry'} back actions={!editId && <Button size="sm" variant="secondary" icon={<Copy size={14} />} onClick={() => setCopyOpen(true)}>Copy</Button>}>
      <div className="mx-auto max-w-xl space-y-4">
        {!editId && (
          <div>
            <Segmented<Mode | 'Week View'> value={mode} size="sm" onChange={(m) => (m === 'Week View' ? nav('/week') : setMode(m))}
              options={['Today', 'Yesterday', 'Select Date', 'Multiple Dates', { value: 'Week View', label: <span className="flex items-center gap-1"><CalendarRange size={13} /> Week View</span> }]} />
            {mode === 'Select Date' && (
              <Input type="date" className="mt-3" value={date} min={u.join_date} onChange={(e) => setDate(e.target.value)} />
            )}
            {mode === 'Multiple Dates' && (
              <div className="mt-3">
                <MiniCalendar selected={dates} onToggle={(d) => setDates((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d].sort()))}
                  disabled={(d) => d < u.join_date || isDateLocked(d)} />
                <p className="mt-2 text-xs text-muted">{dates.length ? `${dates.length} date(s): ${dates.map((d) => fmtDate(d)).join(', ')}` : 'Tap the days to log the same work on each.'}</p>
              </div>
            )}
          </div>
        )}
        {single && <p className="text-sm font-semibold text-ink">{fmtLongDay(single)}</p>}

        {beforeJoin && <Info tone="red">You can't log work before your join date ({fmtDate(u.join_date, true)}).</Info>}
        {lockedDates.length > 0 ? (
          <Card className="border-slate-200 bg-slate-50">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 text-slate-500" size={20} />
              <div className="flex-1">
                <div className="font-semibold">This week is locked</div>
                <p className="text-sm text-muted">Entries for {lockedDates.map((d) => fmtDay(d)).join(', ')} can no longer be edited. Ask Admin to fix it with a correction request.</p>
                <Button size="sm" className="mt-3" onClick={() => nav(`/correction?kind=add&date=${lockedDates[0]}`)}>Request Correction</Button>
              </div>
            </div>
          </Card>
        ) : (
          <>
            {projects.length === 0 && (
              <Info tone="amber">No project allocations yet — you can log internal time below. If this seems wrong, <button className="font-semibold underline" onClick={() => nav('/helpdesk/new')}>contact Helpdesk</button>.</Info>
            )}
            {rows.map((r, i) => (
              <EntryRow key={r.key} index={i} r={r} total={rows.length} projects={projects} editId={editId} onChange={(p) => upd(r.key, p)}
                onRemove={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : [blank()]))} multiplier={targetDates.length || 1} />
            ))}

            {!editId && (
              <Button variant="outline" block icon={<Plus size={16} />} onClick={() => setRows((rs) => [...rs, blank()])}>Add Another Project</Button>
            )}

            <Field label="Location" required hint={!u.location_editable ? 'Set by Admin' : undefined}>
              <div className="relative">
                <MapPin size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <Select value={location} disabled={!u.location_editable} onChange={(e) => setLocation(e.target.value)} className="pl-9">
                  {[...new Set([...locs, location])].map((l) => <option key={l}>{l}</option>)}
                </Select>
              </div>
            </Field>

            {single && (
              <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3 text-sm">
                <span className="text-[#1f3a8a]">Running total for {fmtDate(single)}</span>
                <b className="text-lg text-navy">{fmtH(dayTotal)}</b>
              </div>
            )}

            <div className="sticky bottom-3 z-10 space-y-2 rounded-2xl bg-bg/80 pt-1 backdrop-blur">
              <Button size="lg" block onClick={save} disabled={beforeJoin}>{editId ? 'Save Changes' : 'Save Entry'}</Button>
            </div>
          </>
        )}
      </div>
      <CopyPicker open={copyOpen} onClose={() => setCopyOpen(false)} onEntry={(e) => { setRows([fromEntry(e)]); setCopyOpen(false); toast('Entry copied — adjust and save') }}
        onDay={(d) => { setRows(entriesOn(u.id, d).map(fromEntry)); setCopyOpen(false); toast(`Copied ${fmtDate(d)} — adjust and save`) }} />
    </Page>
  )
}

function EntryRow({ r, index, total, projects, editId, onChange, onRemove, multiplier }: {
  r: RowState; index: number; total: number; projects: ReturnType<typeof assignedProjects>; editId: string | null
  onChange: (p: Partial<RowState>) => void; onRemove: () => void; multiplier: number
}) {
  const store = useStore()
  const isP = r.sel.startsWith('p:')
  const project = isP ? store.get('projects', r.sel.slice(2)) : undefined
  const stages = templateStages(project)
  const hrs = r.hours + r.minutes / 60
  const editing = editId ? store.get('entries', editId) : undefined
  const used = project ? projectUsed(project.id) - (editing?.project_id === project.id ? editing.hours : 0) : 0
  const after = used + hrs * multiplier
  const over = project ? after - project.allocated_hours : 0
  const desc = r.description

  return (
    <Card className="space-y-4">
      {total > 1 && (
        <div className="-mb-1 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Entry {index + 1}</span>
          <button onClick={onRemove} className="flex items-center gap-1 text-xs font-semibold text-red-500"><Trash2 size={13} /> Remove</button>
        </div>
      )}
      <Field label="Project" required>
        <Select value={r.sel} onChange={(e) => onChange({ sel: e.target.value, stage: '' })}>
          <option value="">Select project or category</option>
          {projects.length > 0 && <optgroup label="Your projects">{projects.map((p) => <option key={p.id} value={`p:${p.id}`}>{p.code} — {p.name}</option>)}</optgroup>}
          {editing?.project_id && !projects.some((p) => p.id === editing.project_id) && <option value={`p:${editing.project_id}`}>{projectLabel(editing)}</option>}
          <optgroup label="Internal / non-project">{INTERNAL_CATEGORIES.map((c) => <option key={c} value={`c:${c}`}>{c}</option>)}</optgroup>
        </Select>
      </Field>
      {project && (
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-bg p-2.5 text-center text-xs">
          <div><div className="text-muted">Allocated</div><b className="text-sm">{fmtH(project.allocated_hours)}</b></div>
          <div><div className="text-muted">Used</div><b className="text-sm">{fmtH(Math.round(used * 100) / 100)}</b></div>
          <div><div className="text-muted">Remaining</div><b className={cx('text-sm', used >= project.allocated_hours && 'text-red-600')}>{fmtH(Math.max(0, Math.round((project.allocated_hours - used) * 100) / 100))}</b></div>
        </div>
      )}
      {project && over > 0 && hrs > 0 && (
        <Info tone="amber" icon={<AlertTriangle size={15} className="mt-0.5 shrink-0" />}>Allocation exceeded by {fmtH(Math.round(over * 100) / 100)}. You can still save — genuine work can exceed the estimate.</Info>
      )}
      {isP && (
        <Field label="Stage" required>
          <Select value={r.stage} onChange={(e) => onChange({ stage: e.target.value })}>
            <option value="">Select stage</option>
            {stages.map((s) => <option key={s.name}>{s.name}</option>)}
            {r.stage && !stages.some((s) => s.name === r.stage) && <option>{r.stage}</option>}
          </Select>
        </Field>
      )}
      <Field label="Hours" required>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => onChange({ hours: Math.max(0, r.hours - 1) })} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white"><Minus size={16} /></button>
          <div className="flex h-11 flex-1 items-center justify-center rounded-xl border border-line bg-white text-lg font-bold">{r.hours}</div>
          <button type="button" onClick={() => onChange({ hours: Math.min(8, r.hours + 1), minutes: r.hours + 1 >= 8 ? 0 : r.minutes })} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white"><Plus size={16} /></button>
        </div>
      </Field>
      <Field label="Minutes" required>
        <div className="grid grid-cols-4 gap-2">
          {[0, 15, 30, 45].map((m) => (
            <button key={m} type="button" disabled={r.hours >= 8 && m > 0} onClick={() => onChange({ minutes: m })}
              className={cx('h-10 rounded-xl border text-sm font-semibold disabled:opacity-40', r.minutes === m ? 'border-brand bg-brand-50 text-brand' : 'border-line bg-white')}>{m}</button>
          ))}
        </div>
      </Field>
      <Field label="Description (Optional)" hint={`${desc.length}/150 · What did you work on?`}>
        <Textarea rows={2} maxLength={150} placeholder="Brief description of your work..." value={desc} onChange={(e) => onChange({ description: e.target.value })} />
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {CHIPS.map((c) => (
            <button type="button" key={c} onClick={() => onChange({ description: (desc ? (desc.includes(c) ? desc : `${desc}, ${c}`) : c).slice(0, 150) })}
              className="shrink-0 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand">{c}</button>
          ))}
        </div>
      </Field>
      <Field label="Deliverable / Output (Optional)" hint="e.g. “Fixed 7 bugs”, “Deployed version 2.1”">
        <Input maxLength={150} placeholder="What did you deliver?" value={r.deliverable} onChange={(e) => onChange({ deliverable: e.target.value })} />
      </Field>
      {isP && r.stage && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm"><b>Mark “{r.stage}” stage complete</b><span className="block text-xs text-muted">Counts toward “Stages Completed”</span></span>
          <Toggle checked={r.stage_completed} onChange={(v) => onChange({ stage_completed: v })} />
        </div>
      )}
      {!editId && total === 1 && (r.sel || hrs > 0) && (
        <button onClick={onRemove} className="text-xs font-semibold text-muted">Cancel this row</button>
      )}
    </Card>
  )
}

function CopyPicker({ open, onClose, onEntry, onDay }: { open: boolean; onClose: () => void; onEntry: (e: WorkEntry) => void; onDay: (d: string) => void }) {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const [tab, setTab] = useState<'entry' | 'day' | 'week'>('entry')
  const recent = entriesOf(u.id, addDays(today(), -21)).sort((a, b) => b.date.localeCompare(a.date))
  const days = [...new Set(recent.map((e) => e.date))]
  return (
    <Modal open={open} onClose={onClose} title="Copy previous work">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'entry', label: 'Copy Entry' }, { value: 'day', label: 'Copy Day' }, { value: 'week', label: 'Copy Week' }]} />
      {tab === 'entry' && (recent.length ? recent.slice(0, 30).map((e) => (
        <button key={e.id} onClick={() => onEntry(e)} className="flex w-full items-center justify-between border-b border-line py-2.5 text-left text-sm last:border-0">
          <span className="min-w-0"><span className="block truncate font-medium">{projectLabel(e)}</span><span className="text-xs text-muted">{fmtDay(e.date)} · {e.stage ?? 'Internal'}</span></span>
          <b>{fmtH(e.hours)}</b>
        </button>
      )) : <p className="text-sm text-muted">No recent entries to copy.</p>)}
      {tab === 'day' && (days.length ? days.map((d) => {
        const es = recent.filter((e) => e.date === d)
        return (
          <button key={d} onClick={() => onDay(d)} className="flex w-full items-center justify-between border-b border-line py-2.5 text-left text-sm last:border-0">
            <span><span className="block font-medium">{fmtDay(d)}</span><span className="text-xs text-muted">{es.length} entr{es.length === 1 ? 'y' : 'ies'}</span></span>
            <b>{fmtH(sumH(es))}</b>
          </button>
        )
      }) : <p className="text-sm text-muted">No recent days to copy.</p>)}
      {tab === 'week' && (
        <div className="space-y-3 text-sm">
          <Info icon={<InfoIcon size={15} className="mt-0.5 shrink-0" />}>Copy Week pulls a previous week into the Week View grid so you can adjust it cell by cell.</Info>
          <Button block onClick={() => nav('/week?copy=1')}>Open Week View to copy</Button>
        </div>
      )}
    </Modal>
  )
}
