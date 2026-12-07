import { useState } from 'react'
import { Avatar, Button, Card, Confirm, Empty, Field, Page, Select, Textarea, run, useStore } from '../../ui/kit'
import { BadgeTile } from '../../ui/badges'
import { sendApplause } from '../../lib/actions'
import { empName } from '../../lib/logic'
import { fmtDate } from '../../lib/dates'
import { BADGES } from '../../lib/types'

export default function GiveAchievements() {
  const store = useStore()
  const [emp, setEmp] = useState('')
  const [badge, setBadge] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [all, setAll] = useState(false)
  const emps = store.all('employees').filter((e) => e.role === 'employee' && e.status === 'active').sort((a, b) => a.name.localeCompare(b.name))
  const history = [...store.all('applause')].sort((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    <Page title="Achievements & Applause" subtitle="Celebrate contributions — positive, never a rating or leaderboard">
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Award an Achievement" className="space-y-4">
          <Field label="Employee" required>
            <Select value={emp} onChange={(e) => setEmp(e.target.value)}><option value="">Select employee</option>{emps.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select>
          </Field>
          <Field label="Badge (optional)">
            <div className="grid grid-cols-3 gap-2">{BADGES.map((b) => <BadgeTile key={b} name={b} selected={badge === b} onClick={() => setBadge(badge === b ? null : b)} />)}</div>
          </Field>
          <Field label="Applause message" required hint={`${msg.length}/150`}>
            <Textarea maxLength={150} placeholder="Great work on the mobile app launch!" value={msg} onChange={(e) => setMsg(e.target.value)} />
          </Field>
          <Button block disabled={!emp || !msg.trim()} onClick={() => setConfirm(true)}>Send Recognition</Button>
        </Card>
        <Card title="Recognition History" action={history.length > 8 && <button className="text-xs font-semibold text-brand" onClick={() => setAll(!all)}>{all ? 'Show less' : 'View All →'}</button>}>
          {history.length === 0 ? <Empty title="No recognition sent yet" /> : (all ? history : history.slice(0, 8)).map((a) => (
            <div key={a.id} className="flex items-start gap-3 border-b border-line py-2.5 last:border-0">
              <Avatar name={empName(a.employee_id)} size={34} />
              <div className="min-w-0 text-sm">
                <b>{empName(a.employee_id)}</b> received {a.badge ? <>the badge <span className="text-brand">“{a.badge}”</span></> : 'applause'}
                <div className="text-xs text-muted">“{a.message}” · {fmtDate(a.created_at.slice(0, 10), true)}</div>
              </div>
            </div>
          ))}
        </Card>
      </div>
      <Confirm open={confirm} title="Send recognition?" confirmLabel="Send" onClose={() => setConfirm(false)}
        text={<>Applause can't be edited or revoked once sent. {empName(emp)} will be notified{badge ? ` and receive the “${badge}” badge` : ''}.</>}
        onConfirm={() => { if (run(() => sendApplause(emp, msg, badge), 'Recognition sent 🎉')) { setMsg(''); setBadge(null); setEmp('') } setConfirm(false) }} />
    </Page>
  )
}
