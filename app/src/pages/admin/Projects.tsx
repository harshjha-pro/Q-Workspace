import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, Search, MoreVertical, Archive as ArchiveIcon, Layers, AlertTriangle } from 'lucide-react'
import { Avatar, Button, Card, Confirm, Empty, Field, Info, Input, Page, Pill, Progress, Select, Textarea, cx, run, usePaged, useStore } from '../../ui/kit'
import { archiveProject, saveProject, setAssignments } from '../../lib/actions'
import { fmtH, healthOf, HEALTH_COLORS, projectUsed, templateStages } from '../../lib/logic'

export function ProjectsList() {
  const store = useStore()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('active')
  const [menu, setMenu] = useState<string | null>(null)
  const [arch, setArch] = useState<string | null>(null)
  const rows = store.all('projects').filter((p) => (status === 'all' || p.status === status) && (p.code + p.name).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.code.localeCompare(b.code))
  const { slice, pager } = usePaged(rows, 10)
  return (
    <Page title="Projects" subtitle="Track and manage all projects" actions={<Button size="sm" icon={<Plus size={14} />} onClick={() => nav('/admin/projects/new')}>Create Project</Button>}>
      <div className="mb-3 flex gap-2">
        <Button size="sm" variant="secondary" icon={<Layers size={14} />} onClick={() => nav('/admin/templates')}>Stage Templates</Button>
        <Button size="sm" variant="secondary" icon={<ArchiveIcon size={14} />} onClick={() => nav('/admin/archive')}>Archive & Reports</Button>
      </div>
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9" placeholder="Search projects..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36 shrink-0"><option value="all">All Status</option><option value="active">Active</option><option value="archived">Archived</option></Select>
      </div>
      <Card pad={false}>
        {slice.length === 0 ? <Empty title="No projects found" /> : slice.map((p) => {
          const used = projectUsed(p.id)
          const h = healthOf(p, used)
          return (
            <div key={p.id} className="border-b border-line px-4 py-3 last:border-0">
              <div className="flex items-center gap-3">
                <button onClick={() => nav(`/admin/projects/${p.id}`)} className="min-w-0 flex-1 text-left">
                  <div className="text-sm font-bold">{p.code}</div>
                  <div className="truncate text-xs text-muted">{p.name}</div>
                </button>
                <Pill>{h}</Pill>
                <div className="relative">
                  <button onClick={() => setMenu(menu === p.id ? null : p.id)} className="rounded-lg p-1.5 hover:bg-bg" aria-label="Actions"><MoreVertical size={16} /></button>
                  {menu === p.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenu(null)} />
                      <div className="absolute right-0 z-20 w-44 rounded-xl border border-line bg-white p-1 shadow-lg">
                        <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-bg" onClick={() => nav(`/admin/projects/${p.id}`)}>View / Edit</button>
                        <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-bg" onClick={() => nav(`/admin/analytics/projects?p=${p.id}`)}>Analytics</button>
                        <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-bg" onClick={() => nav(`/admin/gantt/${p.id}`)}>Gantt</button>
                        {p.status === 'active' && <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50" onClick={() => { setMenu(null); setArch(p.id) }}>Archive</button>}
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-3 text-xs">
                <span><span className="text-muted">Allocated </span><b>{fmtH(p.allocated_hours)}</b></span>
                <span><span className="text-muted">Used </span><b>{fmtH(used)}</b></span>
                <span className="text-right"><span className="text-muted">Remaining </span><b className={cx(used > p.allocated_hours && 'text-red-600')}>{used > p.allocated_hours ? `-${fmtH(+(used - p.allocated_hours).toFixed(2))}` : fmtH(+(p.allocated_hours - used).toFixed(2))}</b></span>
              </div>
              <Progress className="mt-1.5" value={used / p.allocated_hours} color={HEALTH_COLORS[h]} />
            </div>
          )
        })}
      </Card>
      {pager}
      <Confirm open={!!arch} title="Archive project?" confirmLabel="Archive" onClose={() => setArch(null)}
        text="The project is removed from employee dropdowns and a final report is generated automatically. Logged data stays intact."
        onConfirm={() => { run(() => archiveProject(arch!), 'Project archived — report generated'); setArch(null) }} />
    </Page>
  )
}

export function ProjectForm() {
  const store = useStore()
  const { id = 'new' } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const p = isNew ? undefined : store.get('projects', id)
  const templates = store.all('templates')
  const defTpl = templates.find((t) => t.is_default)?.id ?? templates[0]?.id ?? ''
  const [name, setName] = useState(p?.name ?? '')
  const [description, setDescription] = useState(p?.description ?? '')
  const [type, setType] = useState(p?.project_type ?? 'Development')
  const [alloc, setAlloc] = useState(p ? String(p.allocated_hours) : '')
  const [start, setStart] = useState(p?.start_date ?? '')
  const [end, setEnd] = useState(p?.end_date ?? '')
  const [tpl, setTpl] = useState(p?.template_id ?? defTpl)
  const [stageDays, setStageDays] = useState<Record<string, number>>(p?.stage_days ?? {})
  const [emps, setEmps] = useState<string[]>(p ? store.all('assignments').filter((a) => a.project_id === p.id).map((a) => a.employee_id) : [])
  const [arch, setArch] = useState(false)
  if (!isNew && !p) return <Page title="Project" back><Empty title="Project not found" /></Page>
  const readOnly = p?.status === 'archived'
  const tplStages = templates.find((t) => t.id === tpl)?.stages ?? []
  const active = store.all('employees').filter((e) => e.role === 'employee' && e.status === 'active')

  const save = () => {
    let newId = ''
    const ok = run(() => {
      const row = saveProject({ id: p?.id, name, description, project_type: type, allocated_hours: Number(alloc), start_date: start || null, end_date: end || null, template_id: tpl, stage_days: stageDays })
      setAssignments(row.id, emps)
      newId = row.id
    }, isNew ? 'Project created' : 'Project saved')
    if (ok) nav(isNew ? `/admin/projects/${newId}` : '/admin/projects', { replace: true })
  }

  return (
    <Page title={isNew ? 'Create Project' : readOnly ? p!.name : 'Edit Project'} back="/admin/projects">
      <div className="mx-auto max-w-3xl space-y-4">
        {readOnly && <Info>This project is archived. <button className="font-semibold underline" onClick={() => nav('/admin/archive')}>Open its report</button>.</Info>}
        <Card className="grid gap-4 md:grid-cols-2">
          <Field label="Project Name" required><Input maxLength={100} value={name} onChange={(e) => setName(e.target.value)} disabled={readOnly} /></Field>
          <Field label="Allocated Hours" required hint="Drives the 70 / 85 / 100 / 110% thresholds"><Input type="number" min={1} value={alloc} onChange={(e) => setAlloc(e.target.value)} disabled={readOnly} /></Field>
          <Field label="Project ID" hint="Auto-generated"><Input value={p?.code ?? 'Assigned on save'} disabled /></Field>
          <Field label="Project Type"><Select value={type} onChange={(e) => setType(e.target.value)} disabled={readOnly}>{['Development', 'SEO', 'App Development', 'Design', 'Marketing', 'Other'].map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Start Date" hint="Required for Gantt visibility"><Input type="date" value={start} onChange={(e) => setStart(e.target.value)} disabled={readOnly} /></Field>
          <Field label="End Date" hint="Required for Gantt visibility"><Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} disabled={readOnly} /></Field>
          <Field label="Description" className="md:col-span-2"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} disabled={readOnly} /></Field>
        </Card>
        {(!start || !end) && !readOnly && <Info tone="amber" icon={<AlertTriangle size={15} className="mt-0.5 shrink-0" />}>Without both planned dates the project won't appear on the Gantt chart. Work logging is unaffected.</Info>}
        <Card title="Stage Template & planned durations" action={<Button size="sm" variant="ghost" onClick={() => nav('/admin/templates')}>Manage templates</Button>}>
          <Select value={tpl} onChange={(e) => { setTpl(e.target.value); setStageDays({}) }} disabled={readOnly}>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <div className="mt-3 space-y-2">
            {tplStages.map((s, i) => (
              <div key={s.name} className="flex items-center gap-3 text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand">{i + 1}</span>
                <span className="flex-1">{s.name}</span>
                <Input type="number" min={0} className="!h-9 w-20" placeholder={s.days != null ? String(s.days) : '—'} disabled={readOnly}
                  value={stageDays[s.name] ?? ''} onChange={(e) => setStageDays((d) => { const n = { ...d }; if (e.target.value === '') delete n[s.name]; else n[s.name] = Number(e.target.value); return n })} />
                <span className="w-8 text-xs text-muted">days</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Leave blank to use the template's default duration. Changes to the template apply going forward.</p>
        </Card>
        <Card title={`Assigned Employees (${emps.length})`}>
          <div className="grid gap-2 sm:grid-cols-2">
            {active.map((e) => (
              <label key={e.id} className={cx('flex items-center gap-2 rounded-xl border px-3 py-2 text-sm', emps.includes(e.id) ? 'border-brand bg-brand-50' : 'border-line')}>
                <input type="checkbox" className="accent-[#2453e6]" disabled={readOnly} checked={emps.includes(e.id)} onChange={() => setEmps((x) => (x.includes(e.id) ? x.filter((y) => y !== e.id) : [...x, e.id]))} />
                <Avatar name={e.name} size={24} /> {e.name}
              </label>
            ))}
          </div>
        </Card>
        {!readOnly && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => nav('/admin/projects')}>Cancel</Button>
            <Button className="flex-1" onClick={save}>Save Project</Button>
            {!isNew && <Button variant="outline" className="!border-red-300 !text-red-600" icon={<ArchiveIcon size={14} />} onClick={() => setArch(true)}>Archive</Button>}
          </div>
        )}
        {p && templateStages(p).length === 0 && <Info tone="red">The selected template has no stages.</Info>}
      </div>
      <Confirm open={arch} title="Archive project?" confirmLabel="Archive" onClose={() => setArch(false)}
        text="It will be removed from employee dropdowns and a final project report will be generated."
        onConfirm={() => { run(() => archiveProject(p!.id), 'Project archived — report generated'); setArch(false); nav('/admin/archive') }} />
    </Page>
  )
}
