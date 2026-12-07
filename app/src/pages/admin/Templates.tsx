import { useEffect, useState } from 'react'
import { Plus, ArrowUp, ArrowDown, X, LayoutTemplate, Trash2 } from 'lucide-react'
import { Button, Card, Confirm, Field, Input, Page, Pill, cx, run, useStore } from '../../ui/kit'
import { deleteTemplate, saveTemplate } from '../../lib/actions'
import { nowIso, uid } from '../../lib/logic'
import type { StageDef, StageTemplate } from '../../lib/types'

export default function Templates() {
  const store = useStore()
  const templates = [...store.all('templates')].sort((a, b) => (a.is_default ? -1 : b.is_default ? 1 : a.name.localeCompare(b.name)))
  const [selId, setSelId] = useState(templates[0]?.id ?? '')
  const [draft, setDraft] = useState<StageTemplate | null>(null)
  const [del, setDel] = useState(false)
  const sel = store.get('templates', selId)
  useEffect(() => { if (sel) setDraft(JSON.parse(JSON.stringify(sel))) }, [selId]) // eslint-disable-line react-hooks/exhaustive-deps
  const users = store.all('projects').filter((p) => p.template_id === selId && p.status === 'active')

  const newTemplate = () => {
    const t: StageTemplate = { id: uid(), name: 'New Template', stages: [{ name: 'Planning', days: 5 }], is_default: false, created_at: nowIso() }
    setSelId(t.id)
    setDraft(t)
  }
  const setStage = (i: number, patch: Partial<StageDef>) => setDraft((d) => d && { ...d, stages: d.stages.map((s, j) => (j === i ? { ...s, ...patch } : s)) })
  const move = (i: number, dir: -1 | 1) => setDraft((d) => {
    if (!d) return d
    const s = [...d.stages]
    const j = i + dir
    if (j < 0 || j >= s.length) return d
    ;[s[i], s[j]] = [s[j], s[i]]
    return { ...d, stages: s }
  })

  return (
    <Page title="Stage Template Management" subtitle="Manage stage templates for different project types" back="/admin/projects" actions={<Button size="sm" icon={<Plus size={14} />} onClick={newTemplate}>New Template</Button>}>
      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        <Card pad={false} className="p-2">
          {templates.map((t) => (
            <button key={t.id} onClick={() => setSelId(t.id)} className={cx('flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium', selId === t.id ? 'bg-brand-50 text-brand' : 'hover:bg-bg')}>
              <LayoutTemplate size={16} /> <span className="flex-1 truncate">{t.name}</span>{t.is_default && <Pill>Default</Pill>}
            </button>
          ))}
          {draft && !store.get('templates', draft.id) && <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-sm font-medium text-brand"><LayoutTemplate size={16} /> {draft.name} (unsaved)</div>}
        </Card>
        {draft && (
          <Card>
            <Field label="Template Name" required><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <div className="mb-2 mt-4 flex items-center justify-between text-xs font-semibold text-muted"><span>Stages (in order)</span><span>Planned days</span></div>
            <div className="space-y-2">
              {draft.stages.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand">{i + 1}</span>
                  <Input className="!h-10" value={s.name} onChange={(e) => setStage(i, { name: e.target.value })} />
                  <Input className="!h-10 w-16 shrink-0" type="number" min={0} value={s.days ?? ''} placeholder="—" onChange={(e) => setStage(i, { days: e.target.value === '' ? null : Number(e.target.value) })} />
                  <div className="flex shrink-0 flex-col">
                    <button onClick={() => move(i, -1)} disabled={i === 0} className="text-muted disabled:opacity-20" aria-label="Move up"><ArrowUp size={14} /></button>
                    <button onClick={() => move(i, 1)} disabled={i === draft.stages.length - 1} className="text-muted disabled:opacity-20" aria-label="Move down"><ArrowDown size={14} /></button>
                  </div>
                  <button onClick={() => setDraft({ ...draft, stages: draft.stages.filter((_, j) => j !== i) })} className="shrink-0 text-muted hover:text-red-500" aria-label="Remove stage"><X size={16} /></button>
                </div>
              ))}
            </div>
            <Button size="sm" variant="ghost" className="mt-2" icon={<Plus size={14} />} onClick={() => setDraft({ ...draft, stages: [...draft.stages, { name: '', days: null }] })}>Add stage</Button>
            <p className="mt-2 text-xs text-muted">Order drives Work Entry, Week View and the Gantt chart. Past entries keep their original stage name.</p>
            {users.length > 0 && <p className="mt-1 text-xs text-muted">Used by: {users.map((p) => p.code).join(', ')}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {store.get('templates', draft.id) && !draft.is_default && <Button variant="outline" className="!border-red-300 !text-red-600" icon={<Trash2 size={14} />} onClick={() => setDel(true)}>Delete</Button>}
              <Button variant="outline" onClick={() => (sel ? setDraft(JSON.parse(JSON.stringify(sel))) : setSelId(templates[0]?.id ?? ''))}>Cancel</Button>
              <Button className="flex-1" onClick={() => run(() => saveTemplate(draft), 'Template saved')}>Save Changes</Button>
            </div>
          </Card>
        )}
      </div>
      <Confirm open={del} title="Delete template?" danger confirmLabel="Delete" onClose={() => setDel(false)}
        text={users.length ? `Blocked: still used by active project(s) ${users.map((p) => p.code).join(', ')}.` : 'This template will be removed.'}
        onConfirm={() => { if (run(() => deleteTemplate(selId), 'Template deleted')) setSelId(templates.find((t) => t.id !== selId)?.id ?? ''); setDel(false) }} />
    </Page>
  )
}
