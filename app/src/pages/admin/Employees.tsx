import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Search, MoreVertical, UserMinus, Clock, BarChart3, CalendarDays, Link2, Trophy } from 'lucide-react'
import { Avatar, Button, Card, Confirm, Empty, Field, Info, Input, Page, Pill, Select, Toggle, run, usePaged, useStore } from '../../ui/kit'
import { currentUser, offboardEmployee, saveEmployee } from '../../lib/actions'
import { addDays, fmtDate, timeAgo, today, weekStart } from '../../lib/dates'
import { assignedProjects, entriesOf, fmtH, leaveDays, missingDays, settings, sumH } from '../../lib/logic'

export function EmployeesList() {
  const store = useStore()
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('active')
  const [menu, setMenu] = useState<string | null>(null)
  const [off, setOff] = useState<string | null>(null)
  const onlyMissing = sp.get('missing') === '1'
  const ws = weekStart(today())
  const rows = store.all('employees')
    .filter((e) => e.role === 'employee')
    .filter((e) => status === 'all' || e.status === status)
    .filter((e) => (e.name + e.code + e.email).toLowerCase().includes(q.toLowerCase()))
    .filter((e) => !onlyMissing || missingDays(e, addDays(ws, -7)).length > 0)
    .sort((a, b) => a.code.localeCompare(b.code))
  const { slice, pager } = usePaged(rows, 10)
  const counts = new Map<string, number>()
  for (const a of store.all('assignments')) counts.set(a.employee_id, (counts.get(a.employee_id) || 0) + 1)

  return (
    <Page title="Employees" subtitle={onlyMissing ? 'Showing employees with missing entries' : 'Manage your team members'} actions={<Button size="sm" icon={<Plus size={14} />} onClick={() => nav('/admin/employees/new')}>Add Employee</Button>}>
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9" placeholder="Search name or Employee ID..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36 shrink-0"><option value="all">All Status</option><option value="active">Active</option><option value="offboarded">Offboarded</option></Select>
      </div>
      <Card pad={false}>
        {slice.length === 0 ? <Empty title="No employees match" /> : slice.map((e) => (
          <div key={e.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">
            <button onClick={() => nav(`/admin/employees/${e.id}`)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <Avatar name={e.name} size={38} />
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{e.name}</span><span className="text-xs text-muted">{e.code} · {counts.get(e.id) || 0} project(s)</span></span>
            </button>
            <Pill>{e.status === 'active' ? 'Active' : 'Offboarded'}</Pill>
            <div className="relative">
              <button onClick={() => setMenu(menu === e.id ? null : e.id)} className="rounded-lg p-1.5 hover:bg-bg" aria-label="Actions"><MoreVertical size={16} /></button>
              {menu === e.id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(null)} />
                  <div className="absolute right-0 z-20 w-44 rounded-xl border border-line bg-white p-1 shadow-lg">
                    <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-bg" onClick={() => nav(`/admin/employees/${e.id}`)}>View Employee</button>
                    <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-bg" onClick={() => nav(`/admin/hours?emp=${e.id}`)}>View Entries</button>
                    {e.status === 'active' && <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50" onClick={() => { setMenu(null); setOff(e.id) }}>Offboard</button>}
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </Card>
      {pager}
      <Confirm open={!!off} title="Offboard employee?" danger confirmLabel="Offboard" onClose={() => setOff(null)}
        text="Login access is revoked immediately. Historical entries remain intact and attributed. This can't be undone — a returning employee gets a new record."
        onConfirm={() => { run(() => offboardEmployee(off!), 'Employee offboarded'); setOff(null) }} />
    </Page>
  )
}

export function EmployeeDetail() {
  const store = useStore()
  const { id = 'new' } = useParams()
  const nav = useNavigate()
  const isNew = id === 'new'
  const e = isNew ? undefined : store.get('employees', id)
  const s = settings()
  const [name, setName] = useState(e?.name ?? '')
  const [email, setEmail] = useState(e?.email ?? '')
  const [loc, setLoc] = useState(e?.default_location ?? s.default_location)
  const [editable, setEditable] = useState(e?.location_editable ?? false)
  const [join, setJoin] = useState(e?.join_date ?? today())
  const [off, setOff] = useState(false)
  if (!isNew && !e) return <Page title="Employee" back><Empty title="Employee not found" /></Page>

  const save = () => {
    let newId = ''
    const ok = run(() => { newId = saveEmployee({ id: e?.id, name, email, default_location: loc, location_editable: editable, join_date: join }).id }, isNew ? 'Employee added' : 'Profile saved')
    if (ok && isNew) nav(`/admin/employees/${newId}`, { replace: true })
  }

  const form = (
    <Card title={isNew ? 'Employee details' : 'Profile'} className="space-y-4">
      <Field label="Name" required><Input value={name} onChange={(x) => setName(x.target.value)} disabled={e?.status === 'offboarded'} /></Field>
      <Field label="Email"><Input type="email" value={email} onChange={(x) => setEmail(x.target.value)} disabled={e?.status === 'offboarded'} /></Field>
      <Field label="Employee ID" hint="System-assigned and immutable"><Input value={e?.code ?? 'Auto-generated on save'} disabled /></Field>
      <Field label="Join date" required><Input type="date" value={join} onChange={(x) => setJoin(x.target.value)} disabled={e?.status === 'offboarded'} /></Field>
      <Field label="Default Location" required>
        <Select value={loc} onChange={(x) => setLoc(x.target.value)} disabled={e?.status === 'offboarded'}>{[...new Set([...s.locations, loc])].map((l) => <option key={l}>{l}</option>)}</Select>
      </Field>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm"><b>Location editable by employee</b><span className="block text-xs text-muted">Off = fixed by Admin</span></span>
        <Toggle checked={editable} onChange={setEditable} disabled={e?.status === 'offboarded'} />
      </div>
      {e?.status !== 'offboarded' && <Button block onClick={save}>{isNew ? 'Add Employee' : 'Save'}</Button>}
    </Card>
  )
  if (isNew || !e) return <Page title="Add Employee" back="/admin/employees"><div className="mx-auto max-w-xl">{form}</div></Page>

  const projects = assignedProjects(e.id)
  const allEntries = entriesOf(e.id)
  const monthHours = sumH(entriesOf(e.id, today().slice(0, 8) + '01'))
  const year = today().slice(0, 4)
  const leaveTaken = store.all('leaves').filter((l) => l.employee_id === e.id && l.status === 'Approved' && l.start_date.startsWith(year)).reduce((a, l) => a + leaveDays(l), 0)
  const activity = [
    ...store.all('audit').filter((a) => a.actor_id === e.id || (a.entity === 'employee' && a.entity_id === e.id)).map((a) => ({ at: a.at, text: `${a.action[0].toUpperCase()}${a.action.slice(1)} ${a.entity}${a.details.project ? ` — ${a.details.project}` : ''}` })),
    ...allEntries.slice(-200).map((x) => ({ at: x.created_at, text: `Logged ${fmtH(x.hours)} on ${x.date}` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6)
  const awards = store.all('applause').filter((a) => a.employee_id === e.id)
  const me = currentUser()

  return (
    <Page title="Employee Details" back="/admin/employees">
      <div className="grid gap-4 md:grid-cols-[280px_1fr]">
        <div className="space-y-4">
          <Card className="text-center">
            <Avatar name={e.name} size={80} className="mx-auto" />
            <div className="mt-2"><Pill>{e.status === 'active' ? 'Active' : 'Offboarded'}</Pill></div>
            <div className="mt-2 text-lg font-bold">{e.name}</div>
            <div className="text-sm text-muted">{e.code}</div>
            {e.offboarded_at && <div className="mt-1 text-xs text-muted">Offboarded {fmtDate(e.offboarded_at.slice(0, 10), true)}</div>}
            <div className="mt-3 grid gap-2">
              <Button size="sm" variant="secondary" icon={<Clock size={14} />} onClick={() => nav(`/admin/hours?emp=${e.id}`)}>View Entries</Button>
              <Button size="sm" variant="secondary" icon={<BarChart3 size={14} />} onClick={() => nav(`/admin/analytics?emp=${e.id}`)}>View Analytics</Button>
              <Button size="sm" variant="secondary" icon={<CalendarDays size={14} />} onClick={() => nav(`/admin/calendar/${e.id}`)}>View Calendar</Button>
              {e.status === 'active' && e.id !== me?.id && <Button size="sm" variant="outline" className="!border-red-300 !text-red-600" icon={<UserMinus size={14} />} onClick={() => setOff(true)}>Offboard</Button>}
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Overview">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-bg p-2"><div className="text-xs text-muted">Projects</div><div className="text-xl font-bold">{projects.length}</div></div>
              <div className="rounded-xl bg-bg p-2"><div className="text-xs text-muted">Hours (month)</div><div className="text-xl font-bold">{fmtH(monthHours)}</div></div>
              <div className="rounded-xl bg-bg p-2"><div className="text-xs text-muted">Leave ({year})</div><div className="text-xl font-bold">{leaveTaken}d</div></div>
            </div>
          </Card>
          <Card title="Project Assignments" action={e.status === 'active' && <Button size="sm" variant="ghost" icon={<Link2 size={14} />} onClick={() => nav(`/admin/assignments?emp=${e.id}`)}>Assign to Project</Button>}>
            {projects.length === 0 ? <p className="text-sm text-muted">No assignments — the employee sees “Allocations Pending”.</p> : projects.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0">
                <span><span className="mr-2 rounded bg-bg px-1.5 py-0.5 text-xs font-semibold text-muted">{p.code}</span>{p.name}</span>
                <b>{fmtH(sumH(allEntries.filter((x) => x.project_id === p.id)))}</b>
              </div>
            ))}
          </Card>
          {e.status === 'offboarded' && <Info>Offboarded profiles are read-only. Historical data stays available for reporting and audit.</Info>}
          {form}
          <Card title="Recognition received">
            {awards.length === 0 ? <p className="text-sm text-muted">None yet.</p> : awards.map((a) => (
              <div key={a.id} className="flex items-center gap-2 border-b border-line py-2 text-sm last:border-0"><Trophy size={14} className="text-amber-500" /><span className="flex-1">{a.badge ? `${a.badge} — ` : ''}{a.message}</span><span className="text-xs text-muted">{fmtDate(a.created_at.slice(0, 10))}</span></div>
            ))}
          </Card>
          <Card title="Recent Activity">
            {activity.length === 0 ? <p className="text-sm text-muted">No activity yet.</p> : activity.map((a, i) => (
              <div key={i} className="flex items-start gap-3 py-1.5 text-sm"><span className="mt-1.5 h-2 w-2 rounded-full bg-brand" /><span className="flex-1">{a.text}<span className="block text-xs text-muted">{timeAgo(a.at)}</span></span></div>
            ))}
          </Card>
        </div>
      </div>
      <Confirm open={off} title="Offboard employee?" danger confirmLabel="Offboard" onClose={() => setOff(false)}
        text="Login access is revoked immediately and project assignments are removed. Historical entries remain intact. Re-activation isn't supported — a returning employee gets a new record."
        onConfirm={() => { run(() => offboardEmployee(e.id), 'Employee offboarded'); setOff(false) }} />
    </Page>
  )
}
