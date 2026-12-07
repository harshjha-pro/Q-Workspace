import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Search, Flag, Send, BookPlus, LifeBuoy } from 'lucide-react'
import { Avatar, Button, Card, Empty, Input, Page, Pill, Select, Tabs, Textarea, cx, run, usePaged, useStore } from '../../ui/kit'
import { addTicketMessage, setTicketStatus, updateTicket } from '../../lib/actions'
import { addDays, fmtDate, fmtDateTime, today } from '../../lib/dates'
import { empName, settings } from '../../lib/logic'
import { TICKET_CATEGORIES, type Ticket, type TicketStatus } from '../../lib/types'

const isLong = (t: Ticket) => (t.status === 'Open' || t.status === 'In Progress') && Date.now() - new Date(t.created_at).getTime() > settings().ticket_flag_days * 86400000

export function TicketQueue() {
  const store = useStore()
  const nav = useNavigate()
  const [status, setStatus] = useState('Open')
  const [cat, setCat] = useState('')
  const [emp, setEmp] = useState('')
  const [days, setDays] = useState('')
  const [q, setQ] = useState('')
  const rows = store.all('tickets')
    .filter((t) => (!status || (status === 'Active' ? t.status === 'Open' || t.status === 'In Progress' : t.status === status)) && (!cat || t.category === cat) && (!emp || t.employee_id === emp) && (!days || t.created_at.slice(0, 10) >= addDays(today(), -Number(days))) && (t.code + t.subject).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(isLong(b)) - Number(isLong(a)) || b.created_at.localeCompare(a.created_at))
  const { slice, pager } = usePaged(rows, 12)
  const long = store.all('tickets').filter(isLong).length
  return (
    <Page title="Helpdesk" subtitle="Manage support tickets and queries" icon={<LifeBuoy size={22} />} actions={<Button size="sm" variant="secondary" onClick={() => nav('/admin/faq')}>FAQs</Button>}>
      {long > 0 && <button onClick={() => setStatus('Active')} className="mb-3 flex w-full items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-left text-sm text-red-700"><Flag size={14} /> {long} ticket(s) open longer than {settings().ticket_flag_days} days</button>}
      <Card className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All Status</option><option value="Active">Open + In Progress</option>{['Open', 'In Progress', 'Resolved', 'Closed'].map((s) => <option key={s}>{s}</option>)}</Select>
        <Select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All Categories</option>{TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
        <Select value={emp} onChange={(e) => setEmp(e.target.value)}><option value="">All Employees</option>{store.all('employees').filter((e) => e.role === 'employee').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select>
        <Select value={days} onChange={(e) => setDays(e.target.value)}><option value="">Any date</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></Select>
        <div className="relative col-span-2 md:col-span-4"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9" placeholder="Search tickets..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </Card>
      <Card pad={false}>
        {slice.length === 0 ? <Empty title="No tickets match these filters" /> : slice.map((t) => (
          <button key={t.id} onClick={() => nav(`/admin/helpdesk/${t.id}`)} className="flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-bg">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">{t.code} · {t.category}{isLong(t) && <span className="flex items-center gap-0.5 text-red-600"><Flag size={11} /> long-open</span>}</div>
              <div className="truncate text-sm font-semibold">{t.subject}</div>
              <div className="text-xs text-muted">{empName(t.employee_id)} · {fmtDate(t.created_at.slice(0, 10))}{t.assigned_to ? ` · → ${empName(t.assigned_to)}` : ' · Unassigned'}</div>
            </div>
            <div className="flex flex-col items-end gap-1"><Pill>{t.status}</Pill><Pill>{t.priority}</Pill></div>
          </button>
        ))}
      </Card>
      {pager}
    </Page>
  )
}

export function AdminTicket() {
  const store = useStore()
  const { id } = useParams()
  const nav = useNavigate()
  const [tab, setTab] = useState<'conv' | 'notes' | 'log'>('conv')
  const [text, setText] = useState('')
  const t = store.get('tickets', id)
  if (!t) return <Page title="Ticket" back="/admin/helpdesk"><Empty title="Ticket not found" /></Page>
  const msgs = store.all('ticket_messages').filter((m) => m.ticket_id === t.id).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const admins = store.all('employees').filter((e) => e.role === 'admin' && e.status === 'active')
  const log = store.all('audit').filter((a) => a.entity === 'ticket' && a.entity_id === t.id).sort((a, b) => b.at.localeCompare(a.at))
  const send = (internal: boolean) => { if (run(() => addTicketMessage(t.id, text, internal), internal ? 'Internal note added' : 'Reply sent')) setText('') }
  const shown = msgs.filter((m) => (tab === 'notes' ? m.internal : !m.internal))
  return (
    <Page title={t.code} back="/admin/helpdesk" actions={<Button size="sm" variant="secondary" icon={<BookPlus size={14} />} onClick={() => nav(`/admin/faq?fromTicket=${t.id}`)}>Convert to FAQ</Button>}>
      <Card className="mb-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h2 className="text-lg font-bold">{t.subject}</h2><div className="text-xs text-muted">{t.category} · by {empName(t.employee_id)} · {fmtDateTime(t.created_at)}</div></div>
          <Pill>{t.status}</Pill>
        </div>
        <p className="mt-3 whitespace-pre-wrap rounded-xl bg-bg p-3 text-sm">{t.description}</p>
        {t.screenshot && <img src={t.screenshot} alt="Screenshot" className="mt-3 max-h-72 w-full rounded-xl border border-line object-contain" />}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="text-xs font-semibold text-muted">Status
            <Select value={t.status} onChange={(e) => run(() => setTicketStatus(t.id, e.target.value as TicketStatus), 'Status updated')}>{['Open', 'In Progress', 'Resolved', 'Closed'].map((s) => <option key={s}>{s}</option>)}</Select>
          </label>
          <label className="text-xs font-semibold text-muted">Priority
            <Select value={t.priority} onChange={(e) => updateTicket(t.id, { priority: e.target.value as Ticket['priority'] })}>{['Low', 'Medium', 'High'].map((s) => <option key={s}>{s}</option>)}</Select>
          </label>
          <label className="text-xs font-semibold text-muted">Assigned to
            <Select value={t.assigned_to ?? ''} onChange={(e) => updateTicket(t.id, { assigned_to: e.target.value || null })}><option value="">Unassigned</option>{admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
          </label>
        </div>
        {t.status === 'Open' && <p className="mt-2 text-[11px] text-muted">Tip: Resolved is the recommended step before Closed (employees can reopen resolved tickets; closed is final).</p>}
        <div className="mt-2 text-[11px] text-muted">Updated {fmtDateTime(t.updated_at)}{t.resolved_at && ` · Resolved ${fmtDateTime(t.resolved_at)}`}{t.closed_at && ` · Closed ${fmtDateTime(t.closed_at)}`}</div>
      </Card>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'conv', label: 'Conversation' }, { value: 'notes', label: 'Internal Notes' }, { value: 'log', label: 'Activity Log' }]} />
      {tab === 'log' ? (
        <Card>{log.length === 0 ? <p className="text-sm text-muted">No activity yet.</p> : log.map((a) => <div key={a.id} className="border-b border-line py-2 text-sm last:border-0"><b>{a.actor_name}</b> {a.action}<div className="text-xs text-muted">{fmtDateTime(a.at)}</div></div>)}</Card>
      ) : (
        <>
          <Card>
            {shown.length === 0 ? <p className="text-sm text-muted">{tab === 'notes' ? 'No internal notes.' : 'No messages yet.'}</p> : shown.map((m) => (
              <div key={m.id} className="flex gap-3 border-b border-line py-3 last:border-0">
                <Avatar name={m.author_name} size={32} />
                <div className="min-w-0"><div className="text-sm font-semibold">{m.author_name} <span className="text-xs font-normal text-muted">{fmtDateTime(m.created_at)}</span></div><div className="whitespace-pre-wrap text-sm">{m.body}</div></div>
              </div>
            ))}
          </Card>
          <div className={cx('mt-3 rounded-2xl border p-3', tab === 'notes' ? 'border-amber-200 bg-amber-50' : 'border-line bg-white')}>
            <Textarea rows={3} maxLength={1000} placeholder={tab === 'notes' ? 'Internal note (visible to admins only)' : 'Type your response...'} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="mt-2 flex justify-end"><Button size="sm" icon={<Send size={14} />} disabled={!text.trim()} onClick={() => send(tab === 'notes')}>{tab === 'notes' ? 'Add Internal Note' : 'Send Reply'}</Button></div>
          </div>
        </>
      )}
    </Page>
  )
}
