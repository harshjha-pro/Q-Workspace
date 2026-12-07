import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, CalendarDays, ChevronDown, Plus } from 'lucide-react'
import { Button, Card, Confirm, Empty, Page, Pill, Select, cx, run, useStore } from '../../ui/kit'
import { cancelLeave, currentUser } from '../../lib/actions'
import { addMonths, fmtDate, fmtDateTime, fmtRange, today } from '../../lib/dates'
import { leaveDays } from '../../lib/logic'

export default function LeaveHistory() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const [months, setMonths] = useState('6')
  const [open, setOpen] = useState<string | null>(null)
  const [cancel, setCancel] = useState<string | null>(null)
  const from = months === 'all' ? '0000' : addMonths(today(), -Number(months))
  const list = store.all('leaves').filter((l) => l.employee_id === u.id && (l.end_date >= from || l.status === 'Pending')).sort((a, b) => b.start_date.localeCompare(a.start_date))
  const year = today().slice(0, 4)
  const taken = store.all('leaves').filter((l) => l.employee_id === u.id && l.status === 'Approved' && l.start_date.startsWith(year)).reduce((a, l) => a + leaveDays(l), 0)

  return (
    <Page title="Leave History" subtitle="View your past and pending leave requests" back actions={<Button size="sm" icon={<Plus size={14} />} onClick={() => nav('/leave/apply')}>Apply</Button>}>
      <div className="mx-auto max-w-xl space-y-4">
        <div className="flex items-center gap-3">
          <Select value={months} onChange={(e) => setMonths(e.target.value)} className="w-44">
            <option value="6">Last 6 Months</option><option value="12">Last 12 Months</option><option value="all">All time</option>
          </Select>
          <div className="ml-auto text-right text-xs text-muted">Leave taken in {year}<div className="text-lg font-bold text-ink">{taken} day(s)</div></div>
        </div>
        <Card pad={false}>
          {list.length === 0 ? <Empty title="No leave history yet" text="Requests you submit will appear here." icon={<CalendarDays size={24} />} /> : list.map((l) => (
            <div key={l.id} className="border-b border-line last:border-0">
              <button onClick={() => setOpen(open === l.id ? null : l.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{fmtRange(l.start_date, l.end_date)}</div>
                  <div className="text-xs text-muted">{l.type}{l.session ? ` (${l.session})` : ''} · {l.reason}</div>
                </div>
                <Pill>{l.status}</Pill>
                <ChevronDown size={16} className={cx('text-muted transition', open === l.id && 'rotate-180')} />
              </button>
              {l.status === 'Rejected' && l.admin_comment && (
                <div className="mx-4 mb-3 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" /><div><b>Admin Comment:</b><br />{l.admin_comment}</div>
                </div>
              )}
              {open === l.id && (
                <div className="mx-4 mb-3 space-y-1 rounded-xl bg-bg p-3 text-xs">
                  <div><span className="text-muted">Days:</span> {leaveDays(l)}</div>
                  <div><span className="text-muted">Notes:</span> {l.notes || '—'}</div>
                  <div><span className="text-muted">Submitted on:</span> {fmtDateTime(l.created_at)}</div>
                  {l.decided_at && <div><span className="text-muted">Decided on:</span> {fmtDate(l.decided_at.slice(0, 10), true)}</div>}
                  {l.admin_comment && l.status !== 'Rejected' && <div><span className="text-muted">Admin comment:</span> {l.admin_comment}</div>}
                  {l.status === 'Pending' && <Button size="sm" variant="outline" className="mt-2" onClick={() => setCancel(l.id)}>Cancel Request</Button>}
                </div>
              )}
            </div>
          ))}
        </Card>
      </div>
      <Confirm open={!!cancel} title="Cancel this request?" text="The pending request will be withdrawn." danger confirmLabel="Withdraw" onClose={() => setCancel(null)}
        onConfirm={() => { run(() => cancelLeave(cancel!), 'Request withdrawn'); setCancel(null) }} />
    </Page>
  )
}
