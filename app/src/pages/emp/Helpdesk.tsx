import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, UploadCloud, X, LifeBuoy, RotateCcw, Send, HelpCircle, ChevronDown, Search } from 'lucide-react'
import { Avatar, Button, Card, Empty, Field, Info, Input, Page, Pill, Select, Tabs, Textarea, cx, run, toast, useStore } from '../../ui/kit'
import { addTicketMessage, createTicket, currentUser, setTicketStatus } from '../../lib/actions'
import { fmtDate, fmtDateTime } from '../../lib/dates'
import { screenshotToDataUrl } from '../../lib/image'
import { TICKET_CATEGORIES } from '../../lib/types'

export function TicketList() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const list = store.all('tickets').filter((t) => t.employee_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    <Page title="Helpdesk Tickets" subtitle="Track your support requests" actions={<Button size="sm" icon={<Plus size={14} />} onClick={() => nav('/helpdesk/new')}>New Ticket</Button>}>
      <button onClick={() => nav('/faq')} className="mb-4 flex w-full items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-3 text-left">
        <HelpCircle className="text-brand" size={22} />
        <span className="flex-1 text-sm"><b className="text-navy">Frequently asked questions</b><span className="block text-xs text-muted">Quick answers before you raise a ticket</span></span>
      </button>
      <Card pad={false}>
        {list.length === 0 ? (
          <Empty title="No tickets raised yet" text="Stuck on an error or not sure how to do something? Raise a ticket." icon={<LifeBuoy size={24} />}
            action={<Button size="sm" onClick={() => nav('/helpdesk/new')}>Raise a ticket</Button>} />
        ) : list.map((t) => (
          <div key={t.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">
            <button onClick={() => nav(`/helpdesk/${t.id}`)} className="min-w-0 flex-1 text-left">
              <div className="text-xs font-semibold text-muted">#{t.code} · {t.category}</div>
              <div className="truncate text-sm font-semibold">{t.subject}</div>
              <div className="text-xs text-muted">Created {fmtDate(t.created_at.slice(0, 10), true)}</div>
            </button>
            <div className="flex flex-col items-end gap-1.5">
              <Pill>{t.status}</Pill>
              {t.status === 'Resolved' && <button onClick={() => run(() => setTicketStatus(t.id, 'Open'), 'Ticket reopened')} className="text-xs font-semibold text-brand">Reopen</button>}
            </div>
          </div>
        ))}
      </Card>
    </Page>
  )
}

export function NewTicket() {
  const nav = useNavigate()
  const [category, setCategory] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [shot, setShot] = useState<string | null>(null)
  const [fileErr, setFileErr] = useState<string | null>(null)
  const ref = useRef<HTMLInputElement>(null)

  const onFile = async (f: File | undefined) => {
    if (!f) return
    setFileErr(null)
    try { setShot(await screenshotToDataUrl(f)) } catch (e) { setFileErr((e as Error).message); setShot(null) }
  }
  const submit = () => {
    if (!category) return toast('Select a category.', 'err')
    if (fileErr) return toast(fileErr, 'err')
    let id = ''
    const ok = run(() => { id = createTicket({ category, subject, description, screenshot: shot }).id }, 'Ticket submitted')
    if (ok) nav(`/helpdesk/${id}`, { replace: true })
  }
  return (
    <Page title="New Ticket" subtitle="Describe your issue and we'll help you" back>
      <div className="mx-auto max-w-xl space-y-4">
        <Card className="space-y-4">
          <Field label="Category" required>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Select category</option>
              {TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          {category === 'Data correction' && (
            <Info>For a specific locked entry, use <b>Calendar → day → Request Correction</b> — it's faster and applies the fix directly. You can still raise a ticket.</Info>
          )}
          <Field label="Subject" required hint={`${subject.length}/100`}>
            <Input maxLength={100} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary" />
          </Field>
          <Field label="Description" required hint={`${description.length}/1000`}>
            <Textarea rows={5} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What happened? What did you expect?" />
          </Field>
          <Field label="Attach Screenshot (Optional)" error={fileErr}>
            <input ref={ref} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
            {shot ? (
              <div className="relative">
                <img src={shot} alt="Screenshot" className="max-h-56 w-full rounded-xl border border-line object-contain" />
                <button type="button" onClick={() => setShot(null)} className="absolute right-2 top-2 rounded-full bg-white p-1 shadow" aria-label="Remove"><X size={14} /></button>
              </div>
            ) : (
              <button type="button" onClick={() => ref.current?.click()}
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files[0]) }}
                className="flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line bg-bg py-6 text-sm text-muted">
                <UploadCloud size={24} className="text-brand" />
                Drag & drop or click to upload
                <span className="text-xs">(PNG, JPG up to 5MB)</span>
              </button>
            )}
          </Field>
        </Card>
        <Button size="lg" block onClick={submit}>Submit Ticket</Button>
        <Button variant="outline" block onClick={() => nav(-1)}>Cancel</Button>
      </div>
    </Page>
  )
}

export function TicketDetail() {
  const store = useStore()
  const u = currentUser()!
  const { id } = useParams()
  const nav = useNavigate()
  const t = store.get('tickets', id)
  const [reply, setReply] = useState('')
  if (!t || t.employee_id !== u.id) return <Page title="Ticket" back><Empty title="Ticket not found" /></Page>
  const msgs = store.all('ticket_messages').filter((m) => m.ticket_id === t.id && !m.internal).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const send = () => { if (run(() => addTicketMessage(t.id, reply))) setReply('') }
  return (
    <Page title="Ticket Details" back>
      <div className="mx-auto max-w-xl space-y-4">
        <Card>
          <div className="flex items-start justify-between gap-2">
            <div><div className="text-xs font-semibold text-muted">#{t.code}</div><h2 className="text-lg font-bold">{t.subject}</h2></div>
            <Pill>{t.status}</Pill>
          </div>
          <dl className="mt-3 grid grid-cols-[90px_1fr] gap-y-1 text-sm">
            <dt className="text-muted">Category:</dt><dd>{t.category}</dd>
            <dt className="text-muted">Created:</dt><dd>{fmtDateTime(t.created_at)}</dd>
            <dt className="text-muted">Updated:</dt><dd>{fmtDateTime(t.updated_at)}</dd>
            {t.resolved_at && <><dt className="text-muted">Resolved:</dt><dd>{fmtDateTime(t.resolved_at)}</dd></>}
          </dl>
          <p className="mt-3 whitespace-pre-wrap rounded-xl bg-bg p-3 text-sm">{t.description}</p>
          {t.screenshot && <img src={t.screenshot} alt="Screenshot" className="mt-3 max-h-64 w-full rounded-xl border border-line object-contain" />}
        </Card>
        <Card title="Conversation">
          {msgs.length === 0 ? <p className="text-sm text-muted">No responses yet. The support team will reply here.</p> : (
            <div className="space-y-3">
              {msgs.map((m) => (
                <div key={m.id} className={cx('flex gap-2', m.author_id === u.id && 'flex-row-reverse')}>
                  <Avatar name={m.author_role === 'admin' ? 'Support Team' : m.author_name} size={30} />
                  <div className={cx('max-w-[80%] rounded-2xl px-3 py-2 text-sm', m.author_id === u.id ? 'bg-navy text-white' : 'bg-brand-50 text-ink')}>
                    <div className={cx('text-[11px] font-semibold', m.author_id === u.id ? 'text-white/70' : 'text-muted')}>{m.author_role === 'admin' ? 'Support Team' : 'You'} · {fmtDateTime(m.created_at)}</div>
                    <div className="whitespace-pre-wrap">{m.body}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        {t.status === 'Resolved' && <Button variant="outline" block icon={<RotateCcw size={16} />} onClick={() => run(() => setTicketStatus(t.id, 'Open'), 'Ticket reopened')}>Reopen Ticket</Button>}
        {t.status === 'Closed' ? (
          <Info>This ticket is closed. If the issue comes back, please <button className="font-semibold underline" onClick={() => nav('/helpdesk/new')}>raise a new ticket</button>.</Info>
        ) : (
          <div className="flex gap-2">
            <Input placeholder="Add a reply..." maxLength={500} value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
            <Button onClick={send} disabled={!reply.trim()} icon={<Send size={14} />}>Reply</Button>
          </div>
        )}
      </div>
    </Page>
  )
}

export function FaqView() {
  const store = useStore()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState<string | null>(null)
  const cats = ['All', ...new Set(store.all('faqs').map((f) => f.category))]
  const list = store.all('faqs').filter((f) => (cat === 'All' || f.category === cat) && (f.question + f.answer).toLowerCase().includes(q.toLowerCase()))
  return (
    <Page title="FAQs" subtitle="Self-service answers to common questions" back>
      <div className="relative mb-3"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9" placeholder="Search FAQs..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Tabs value={cat} onChange={setCat} tabs={cats.map((c) => ({ value: c, label: c }))} />
      <Card pad={false}>
        {list.length === 0 ? <Empty title="No FAQs found" action={<Button size="sm" onClick={() => nav('/helpdesk/new')}>Raise a ticket</Button>} /> : list.map((f) => (
          <div key={f.id} className="border-b border-line last:border-0">
            <button onClick={() => setOpen(open === f.id ? null : f.id)} className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-semibold">
              <span className="flex-1">{f.question}</span><ChevronDown size={16} className={cx('text-muted transition', open === f.id && 'rotate-180')} />
            </button>
            {open === f.id && <p className="whitespace-pre-wrap px-4 pb-3 text-sm text-muted">{f.answer}</p>}
          </div>
        ))}
      </Card>
    </Page>
  )
}
