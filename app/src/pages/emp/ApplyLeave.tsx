import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, History } from 'lucide-react'
import { Button, Card, Field, Info, Input, Page, Segmented, Select, Textarea, run } from '../../ui/kit'
import { applyLeave, currentUser } from '../../lib/actions'
import { addDays, fmtDate, range, today } from '../../lib/dates'
import { entriesOf, settings } from '../../lib/logic'
import type { LeaveRequest, LeaveType } from '../../lib/types'

export default function ApplyLeave() {
  const u = currentUser()!
  const nav = useNavigate()
  const [type, setType] = useState<LeaveType>('Full Day')
  const [start, setStart] = useState(today())
  const [end, setEnd] = useState(today())
  const [session, setSession] = useState<'AM' | 'PM'>('AM')
  const [reason, setReason] = useState<LeaveRequest['reason'] | ''>('')
  const [notes, setNotes] = useState('')
  const realEnd = type === 'Multiple Days' ? end : start
  const overlap = start && realEnd >= start ? entriesOf(u.id, start, realEnd) : []
  const overlapDays = [...new Set(overlap.map((e) => e.date))]
  const min = addDays(today(), -settings().retro_leave_days)
  const retro = start < today()

  const submit = () => {
    if (!reason) return run(() => { throw new Error('Select a reason.') })
    const ok = run(() => applyLeave({ type, start_date: start, end_date: realEnd, session, reason, notes }), 'Leave request submitted')
    if (ok) nav('/leave/history', { replace: true })
  }

  return (
    <Page title="Apply for Leave" back actions={<Button size="sm" variant="secondary" icon={<History size={14} />} onClick={() => nav('/leave/history')}>History</Button>}>
      <div className="mx-auto max-w-xl space-y-4">
        <Card className="space-y-4">
          <Field label="Leave Type" required>
            <Segmented value={type} onChange={setType} options={['Full Day', 'Half Day', 'Multiple Days']} size="sm" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date" required className={type === 'Multiple Days' ? '' : 'col-span-2'}>
              <Input type="date" value={start} min={min} onChange={(e) => { setStart(e.target.value); if (end < e.target.value) setEnd(e.target.value) }} />
            </Field>
            {type === 'Multiple Days' && (
              <Field label="End Date" required>
                <Input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
              </Field>
            )}
          </div>
          {type === 'Half Day' && (
            <Field label="Session" required>
              <Segmented value={session} onChange={setSession} options={[{ value: 'AM', label: 'Morning (AM)' }, { value: 'PM', label: 'Afternoon (PM)' }]} size="sm" />
            </Field>
          )}
          <Field label="Reason" required>
            <Select value={reason} onChange={(e) => setReason(e.target.value as LeaveRequest['reason'])}>
              <option value="">Select Reason</option>
              {['Personal', 'Sick', 'Holiday', 'Other'].map((r) => <option key={r}>{r}</option>)}
            </Select>
          </Field>
          <Field label={`Notes ${reason === 'Other' || retro ? '' : '(Optional)'}`} required={reason === 'Other' || retro} hint={`${notes.length}/250${retro ? ' · Retroactive requests need an explanatory note' : ''}`}>
            <Textarea maxLength={250} placeholder="Add any additional details..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </Card>
        {overlapDays.length > 0 && (
          <Info tone="amber" icon={<AlertTriangle size={15} className="mt-0.5 shrink-0" />}>
            You already logged work on {overlapDays.map((d) => fmtDate(d)).join(', ')}. You can still submit — this is just for your awareness.
          </Info>
        )}
        {type === 'Multiple Days' && realEnd >= start && <p className="text-center text-xs text-muted">{range(start, realEnd).length} calendar day(s)</p>}
        <Button size="lg" block onClick={submit}>Submit Request</Button>
        <Button variant="outline" block onClick={() => nav(-1)}>Cancel</Button>
      </div>
    </Page>
  )
}
