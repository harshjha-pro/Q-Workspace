import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, AlertTriangle } from 'lucide-react'
import { Avatar, Button, Card, Empty, Field, Info, Modal, Page, Pill, Tabs, Textarea, run, useStore } from '../../ui/kit'
import { decideLeave } from '../../lib/actions'
import { addDays, DOW_SHORT, fmtDate, fmtDateTime, fmtMonth, fmtRange, monthEnd, monthStart, today, weekStart, addMonths } from '../../lib/dates'
import { empName, entriesOf, leaveDays } from '../../lib/logic'
import type { LeaveRequest } from '../../lib/types'

export default function LeaveAdmin() {
  const store = useStore()
  const nav = useNavigate()
  const [tab, setTab] = useState<'Pending' | 'Approved' | 'Rejected' | 'All'>('Pending')
  const [act, setAct] = useState<{ l: LeaveRequest; approve: boolean } | null>(null)
  const [comment, setComment] = useState('')
  const [month, setMonth] = useState(monthStart(today()))
  const all = store.all('leaves')
  const list = all.filter((l) => tab === 'All' || l.status === tab).sort((a, b) => (tab === 'Pending' ? a.start_date.localeCompare(b.start_date) : b.start_date.localeCompare(a.start_date)))
  const pending = all.filter((l) => l.status === 'Pending').length

  const overlap = act?.approve ? all.find((x) => x.id !== act.l.id && x.employee_id === act.l.employee_id && x.status === 'Approved' && x.start_date <= act.l.end_date && x.end_date >= act.l.start_date) : undefined
  const workOverlap = act ? entriesOf(act.l.employee_id, act.l.start_date, act.l.end_date).length : 0

  // leave calendar
  const start = weekStart(month)
  const cells: string[] = []
  for (let d = start; d <= monthEnd(month) || cells.length % 7; d = addDays(d, 1)) cells.push(d)
  const approved = all.filter((l) => l.status === 'Approved')
  const onDay = (d: string) => approved.filter((l) => l.start_date <= d && l.end_date >= d)

  return (
    <Page title="Leave Management" subtitle="Review and manage leave requests">
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'Pending', label: `Pending (${pending})` }, { value: 'Approved', label: 'Approved' }, { value: 'Rejected', label: 'Rejected' }, { value: 'All', label: 'All' }]} />
      <div className="grid gap-4 md:grid-cols-[1fr_340px]">
        <Card pad={false}>
          {list.length === 0 ? <Empty title={`No ${tab === 'All' ? '' : tab.toLowerCase()} requests`} /> : list.map((l) => (
            <div key={l.id} className="flex items-start gap-3 border-b border-line px-4 py-3 last:border-0">
              <Avatar name={empName(l.employee_id)} size={38} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{empName(l.employee_id)}</div>
                <div className="text-xs text-ink">{l.type}{l.session ? ` (${l.session})` : ''} · {leaveDays(l)} day(s)</div>
                <div className="text-xs text-muted">{fmtRange(l.start_date, l.end_date)}</div>
                <div className="text-xs text-muted">Reason: {l.reason}{l.notes && ` — ${l.notes}`}</div>
                {l.admin_comment && <div className="text-xs text-red-600">Comment: {l.admin_comment}</div>}
                <button onClick={() => nav(`/admin/calendar/${l.employee_id}?m=${monthStart(l.start_date)}`)} className="mt-1 flex items-center gap-1 text-xs font-semibold text-brand"><CalendarDays size={12} /> View Employee Calendar</button>
              </div>
              {l.status === 'Pending' ? (
                <div className="flex flex-col gap-1.5">
                  <Button size="sm" variant="success" onClick={() => { setComment(''); setAct({ l, approve: true }) }}>Approve</Button>
                  <Button size="sm" variant="danger" onClick={() => { setComment(''); setAct({ l, approve: false }) }}>Reject</Button>
                </div>
              ) : <Pill>{l.status}</Pill>}
            </div>
          ))}
        </Card>
        <Card title="Leave Calendar">
          <div className="mb-2 flex items-center justify-between text-sm">
            <button onClick={() => setMonth(addMonths(month, -1))} className="rounded-lg px-2 hover:bg-bg">‹</button>
            <b>{fmtMonth(month)}</b>
            <button onClick={() => setMonth(addMonths(month, 1))} className="rounded-lg px-2 hover:bg-bg">›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted">{DOW_SHORT.map((d) => <div key={d}>{d}</div>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((d) => {
              const ls = onDay(d)
              return (
                <div key={d} title={ls.map((l) => empName(l.employee_id)).join(', ')}
                  className={`flex aspect-square flex-col items-center justify-center rounded-lg text-xs ${d.slice(0, 7) !== month.slice(0, 7) ? 'opacity-30' : ''} ${ls.length ? 'bg-blue-100 font-bold text-blue-800' : ''} ${d === today() ? 'ring-1 ring-navy' : ''}`}>
                  {Number(d.slice(8))}{ls.length > 0 && <span className="text-[8px]">{ls.length}</span>}
                </div>
              )
            })}
          </div>
          <p className="mt-2 text-[11px] text-muted">Approved leave per day. Hover a day to see who.</p>
        </Card>
      </div>
      {act && (
        <Modal open onClose={() => setAct(null)} title={act.approve ? 'Approve leave' : 'Reject leave'}
          footer={<><Button variant="outline" block onClick={() => setAct(null)}>Cancel</Button><Button variant={act.approve ? 'success' : 'danger'} block onClick={() => { run(() => decideLeave(act.l.id, act.approve, comment), act.approve ? 'Leave approved' : 'Leave rejected'); setAct(null) }}>{act.approve ? 'Approve' : 'Reject'}</Button></>}>
          <p className="text-sm"><b>{empName(act.l.employee_id)}</b> · {act.l.type} · {fmtRange(act.l.start_date, act.l.end_date)}</p>
          <p className="text-xs text-muted">Submitted {fmtDateTime(act.l.created_at)}</p>
          {overlap && <div className="mt-3"><Info tone="amber" icon={<AlertTriangle size={14} className="mt-0.5 shrink-0" />}>Overlaps already-approved leave ({fmtRange(overlap.start_date, overlap.end_date)}).</Info></div>}
          {workOverlap > 0 && <div className="mt-3"><Info>{workOverlap} work entr{workOverlap === 1 ? 'y' : 'ies'} already logged in this range ({fmtDate(act.l.start_date)}…). The calendar will show Leave for these days.</Info></div>}
          <Field className="mt-3" label={act.approve ? 'Comment (optional)' : 'Rejection comment (recommended)'} hint={`${comment.length}/250 · shown to the employee`}>
            <Textarea maxLength={250} value={comment} onChange={(e) => setComment(e.target.value)} />
          </Field>
        </Modal>
      )}
    </Page>
  )
}
