import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Avatar, Button, Card, Empty, Field, Modal, Page, Pill, Select, Tabs, Textarea, run, useStore } from '../../ui/kit'
import { decideCorrection } from '../../lib/actions'
import { fmtDate, fmtDateTime } from '../../lib/dates'
import { empName, fmtH, projectLabel } from '../../lib/logic'
import type { CorrectionProposal, CorrectionRequest } from '../../lib/types'

const describe = (p: CorrectionProposal | null) => (p ? `${projectLabel(p)} · ${p.stage ?? 'Internal'} · ${fmtH(p.hours)}` : '—')

export default function Corrections() {
  const store = useStore()
  const [tab, setTab] = useState<'Pending' | 'Approved' | 'Rejected' | 'All'>('Pending')
  const [act, setAct] = useState<{ c: CorrectionRequest; approve: boolean } | null>(null)
  const [comment, setComment] = useState('')
  const [hours, setHours] = useState<number | null>(null)
  const all = store.all('corrections')
  const list = all.filter((c) => tab === 'All' || c.status === tab).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const pending = all.filter((c) => c.status === 'Pending').length
  const history = (c: CorrectionRequest) => all.filter((x) => x.id !== c.id && ((c.entry_id && x.entry_id === c.entry_id) || (x.employee_id === c.employee_id && x.date === c.date)))

  return (
    <Page title="Correction Requests" subtitle="Review and approve work entry corrections for locked weeks" back="/admin/hours">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'Pending', label: `Pending (${pending})` }, { value: 'Approved', label: 'Approved' }, { value: 'Rejected', label: 'Rejected' }, { value: 'All', label: 'All' }]} />
      <Card pad={false}>
        {list.length === 0 ? <Empty title="No correction requests" /> : list.map((c) => {
          const h = history(c)
          return (
            <div key={c.id} className="border-b border-line px-4 py-3 last:border-0">
              <div className="flex items-start gap-3">
                <Avatar name={empName(c.employee_id)} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{empName(c.employee_id)} <span className="font-normal text-muted">· entry {fmtDate(c.date, true)}</span></div>
                  <div className="text-xs font-semibold text-brand">{c.kind === 'add' ? 'Add missing entry' : c.kind === 'delete' ? 'Remove entry' : 'Change entry'}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-xs">
                    {c.kind !== 'add' && <span className="rounded bg-bg px-1.5 py-0.5 line-through decoration-red-400">{describe(c.original)}</span>}
                    {c.kind === 'edit' && <ArrowRight size={12} className="text-muted" />}
                    {c.kind !== 'delete' && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-800">{describe(c.proposed)}</span>}
                  </div>
                  <div className="mt-1 text-xs text-muted">“{c.reason}” · submitted {fmtDateTime(c.created_at)}</div>
                  {c.admin_comment && <div className="text-xs text-muted">Admin: {c.admin_comment}</div>}
                  {h.length > 0 && <div className="mt-1 text-[11px] text-violet-700">{h.length} other request(s) for this entry/day: {h.map((x) => `${x.status} (${fmtDate(x.created_at.slice(0, 10))})`).join(', ')}</div>}
                </div>
                {c.status === 'Pending' ? (
                  <div className="flex flex-col gap-1.5">
                    <Button size="sm" variant="success" onClick={() => { setComment(''); setHours(c.proposed?.hours ?? null); setAct({ c, approve: true }) }}>Approve</Button>
                    <Button size="sm" variant="danger" onClick={() => { setComment(''); setAct({ c, approve: false }) }}>Reject</Button>
                  </div>
                ) : <Pill>{c.status}</Pill>}
              </div>
            </div>
          )
        })}
      </Card>
      {act && (
        <Modal open onClose={() => setAct(null)} title={act.approve ? 'Approve correction' : 'Reject correction'}
          footer={<><Button variant="outline" block onClick={() => setAct(null)}>Cancel</Button><Button variant={act.approve ? 'success' : 'danger'} block onClick={() => {
            run(() => decideCorrection(act.c.id, act.approve, comment, act.approve && act.c.proposed && hours ? { ...act.c.proposed, hours } : undefined), act.approve ? 'Correction applied — entry re-locked' : 'Correction rejected')
            setAct(null)
          }}>{act.approve ? 'Approve & apply' : 'Reject'}</Button></>}>
          <p className="text-sm text-muted">{act.approve ? 'The change is applied to the locked entry as an Admin edit, recorded in the audit trail, and the week stays locked.' : 'The entry stays locked as-is. Your comment is shown to the employee.'}</p>
          {act.approve && act.c.proposed && (
            <Field className="mt-3" label="Hours to apply" hint="Adjust if needed before applying">
              <Select value={hours ?? ''} onChange={(e) => setHours(Number(e.target.value))}>{Array.from({ length: 32 }, (_, i) => (i + 1) / 4).map((h) => <option key={h} value={h}>{fmtH(h)}</option>)}</Select>
            </Field>
          )}
          <Field className="mt-3" label="Comment (optional)"><Textarea maxLength={250} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
        </Modal>
      )}
    </Page>
  )
}
