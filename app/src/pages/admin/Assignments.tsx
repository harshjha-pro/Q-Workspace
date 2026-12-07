import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, X, FolderKanban, Plus } from 'lucide-react'
import { Avatar, Button, Card, Empty, Input, Page, Tabs, cx, run, useStore } from '../../ui/kit'
import { setAssignments } from '../../lib/actions'
import { entriesOf, fmtH, sumH } from '../../lib/logic'

export default function Assignments() {
  const store = useStore()
  const [sp] = useSearchParams()
  const [tab, setTab] = useState<'project' | 'employee'>(sp.get('emp') ? 'employee' : 'project')
  const projects = store.all('projects').filter((p) => p.status === 'active').sort((a, b) => a.code.localeCompare(b.code))
  const emps = store.all('employees').filter((e) => e.role === 'employee' && e.status === 'active').sort((a, b) => a.name.localeCompare(b.name))
  const [pid, setPid] = useState(projects[0]?.id ?? '')
  const [eid, setEid] = useState(sp.get('emp') ?? emps[0]?.id ?? '')
  const current = (p: string) => store.all('assignments').filter((a) => a.project_id === p).map((a) => a.employee_id)
  const [draft, setDraft] = useState<string[]>(current(pid))
  const [q, setQ] = useState('')
  useEffect(() => setDraft(current(pid)), [pid]) // eslint-disable-line react-hooks/exhaustive-deps

  const empProjects = (e: string) => store.all('assignments').filter((a) => a.employee_id === e).map((a) => a.project_id)
  const [eDraft, setEDraft] = useState<string[]>(empProjects(eid))
  useEffect(() => setEDraft(empProjects(eid)), [eid]) // eslint-disable-line react-hooks/exhaustive-deps

  const saveByProject = () => run(() => setAssignments(pid, draft), 'Assignments saved')
  const saveByEmployee = () => run(() => {
    for (const p of projects) {
      const cur = current(p.id)
      const want = eDraft.includes(p.id)
      if (want && !cur.includes(eid)) setAssignments(p.id, [...cur, eid])
      if (!want && cur.includes(eid)) setAssignments(p.id, cur.filter((x) => x !== eid))
    }
  }, 'Assignments saved')

  const unassigned = emps.filter((e) => !draft.includes(e.id) && e.name.toLowerCase().includes(q.toLowerCase()))
  const p = store.get('projects', pid)

  return (
    <Page title="Assignments" subtitle="Assign employees to projects — only assigned projects appear in their dropdown">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'project', label: 'By project' }, { value: 'employee', label: 'By employee' }]} />
      {tab === 'project' ? (
        <div className="grid gap-4 md:grid-cols-[260px_1fr]">
          <Card title="Projects" pad>
            <div className="-mx-2 space-y-1">
              {projects.map((x) => (
                <button key={x.id} onClick={() => setPid(x.id)} className={cx('flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left', pid === x.id ? 'bg-brand-50 text-brand' : 'hover:bg-bg')}>
                  <FolderKanban size={16} /><span className="min-w-0"><span className="block text-sm font-bold">{x.code}</span><span className="block truncate text-xs text-muted">{x.name}</span></span>
                </button>
              ))}
            </div>
          </Card>
          {p ? (
            <div className="space-y-4">
              <Card title={`Assigned Employees (${draft.length})`} action={draft.length > 0 && <button className="text-xs font-semibold text-brand" onClick={() => setDraft([])}>Unassign All</button>}>
                {draft.length === 0 ? <p className="text-sm text-muted">Nobody assigned yet.</p> : draft.map((id) => {
                  const e = store.get('employees', id)
                  const logged = sumH(entriesOf(id).filter((x) => x.project_id === pid))
                  return (
                    <div key={id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
                      <Avatar name={e?.name ?? '?'} size={30} />
                      <span className="flex-1 text-sm">{e?.name}<span className="block text-xs text-muted">{logged ? `${fmtH(logged)} logged — history is kept if unassigned` : 'No hours logged'}</span></span>
                      <button onClick={() => setDraft((d) => d.filter((x) => x !== id))} className="text-muted hover:text-red-500" aria-label="Unassign"><X size={16} /></button>
                    </div>
                  )
                })}
              </Card>
              <Card title="Add employees">
                <div className="relative mb-2"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9" placeholder="Search employees..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
                {unassigned.length === 0 ? <p className="text-sm text-muted">Everyone is assigned.</p> : unassigned.map((e) => (
                  <button key={e.id} onClick={() => setDraft((d) => [...d, e.id])} className="flex w-full items-center gap-3 border-b border-line py-2 text-left last:border-0">
                    <Avatar name={e.name} size={30} /><span className="flex-1 text-sm">{e.name}</span><Plus size={16} className="text-brand" />
                  </button>
                ))}
              </Card>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setDraft(current(pid))}>Cancel</Button>
                <Button className="flex-1" onClick={saveByProject}>Save Assignments</Button>
              </div>
            </div>
          ) : <Empty title="No active projects" />}
        </div>
      ) : (
        <div className="mx-auto max-w-xl space-y-4">
          <select value={eid} onChange={(e) => setEid(e.target.value)} className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm">
            {emps.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.code})</option>)}
          </select>
          <Card title="Projects">
            {projects.map((x) => (
              <label key={x.id} className="flex items-center gap-3 border-b border-line py-2.5 text-sm last:border-0">
                <input type="checkbox" className="accent-[#2453e6]" checked={eDraft.includes(x.id)} onChange={() => setEDraft((d) => (d.includes(x.id) ? d.filter((y) => y !== x.id) : [...d, x.id]))} />
                <span className="flex-1"><b>{x.code}</b> {x.name}</span>
              </label>
            ))}
          </Card>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEDraft(empProjects(eid))}>Cancel</Button>
            <Button className="flex-1" onClick={saveByEmployee}>Save Assignments</Button>
          </div>
        </div>
      )}
    </Page>
  )
}
