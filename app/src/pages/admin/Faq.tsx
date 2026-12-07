import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Pencil, Trash2, Plus, BookOpen } from 'lucide-react'
import { Button, Card, Confirm, Empty, Field, Input, Page, Select, Textarea, run, useStore } from '../../ui/kit'
import { deleteFaq, saveFaq } from '../../lib/actions'
import { uid } from '../../lib/logic'
import { TICKET_CATEGORIES, type Faq } from '../../lib/types'

const CATS = ['General', ...TICKET_CATEGORIES]

export default function FaqAdmin() {
  const store = useStore()
  const [sp] = useSearchParams()
  const [q, setQ] = useState('')
  const [form, setForm] = useState<Pick<Faq, 'id' | 'category' | 'question' | 'answer'> & { created_at?: string }>({ id: '', category: 'General', question: '', answer: '' })
  const [del, setDel] = useState<string | null>(null)
  useEffect(() => {
    const t = store.get('tickets', sp.get('fromTicket'))
    if (t) setForm({ id: '', category: t.category, question: t.subject, answer: t.description })
  }, [sp]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = store.all('faqs').filter((f) => (f.question + f.answer + f.category).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.category.localeCompare(b.category))
  const save = () => { if (run(() => saveFaq({ ...form, id: form.id || uid() }), form.id ? 'FAQ updated' : 'FAQ published')) setForm({ id: '', category: 'General', question: '', answer: '' }) }
  return (
    <Page title="FAQs" subtitle="Manage frequently asked questions — visible to all employees" back="/admin/helpdesk" icon={<BookOpen size={22} />}>
      <div className="grid gap-4 md:grid-cols-[1fr_360px]">
        <div>
          <div className="relative mb-3"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><Input className="pl-9" placeholder="Search FAQs..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Card pad={false}>
            {list.length === 0 ? <Empty title="No FAQ entries yet" text="Convert a recurring ticket or add one here." /> : list.map((f) => (
              <div key={f.id} className="flex items-start gap-3 border-b border-line px-4 py-3 last:border-0">
                <div className="min-w-0 flex-1"><div className="text-xs font-semibold text-brand">{f.category}</div><div className="text-sm font-semibold">{f.question}</div><div className="line-clamp-2 text-xs text-muted">{f.answer}</div></div>
                <button onClick={() => setForm(f)} className="rounded-lg p-1.5 text-brand hover:bg-brand-50" aria-label="Edit"><Pencil size={15} /></button>
                <button onClick={() => setDel(f.id)} className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-500" aria-label="Delete"><Trash2 size={15} /></button>
              </div>
            ))}
          </Card>
        </div>
        <Card title={form.id ? 'Edit FAQ' : 'Create FAQ'} className="h-fit space-y-3">
          <Field label="Category" required><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{[...new Set([...CATS, form.category])].map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Question" required><Input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} /></Field>
          <Field label="Answer" required><Textarea rows={5} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} /></Field>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setForm({ id: '', category: 'General', question: '', answer: '' })}>Cancel</Button>
            <Button className="flex-1" icon={form.id ? undefined : <Plus size={14} />} onClick={save}>{form.id ? 'Save FAQ' : 'Add FAQ'}</Button>
          </div>
        </Card>
      </div>
      <Confirm open={!!del} title="Delete FAQ?" danger confirmLabel="Delete" text="This FAQ entry will be removed for everyone." onClose={() => setDel(null)} onConfirm={() => { run(() => deleteFaq(del!), 'FAQ deleted'); setDel(null) }} />
    </Page>
  )
}
