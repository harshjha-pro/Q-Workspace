import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, Field, Info, Input, Page, Segmented, Select, Textarea, run, useStore } from '../../ui/kit'
import { currentUser, requestCorrection } from '../../lib/actions'
import { fmtLongDay, today } from '../../lib/dates'
import { assignedProjects, entriesOn, fmtH, projectLabel, settings, templateStages } from '../../lib/logic'
import { INTERNAL_CATEGORIES, type CorrectionKind } from '../../lib/types'

export default function Correction() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const date = sp.get('date') ?? today()
  const dayEntries = entriesOn(u.id, date)
  const [kind, setKind] = useState<CorrectionKind>((sp.get('kind') as CorrectionKind) || 'edit')
  const [entryId, setEntryId] = useState(sp.get('entry') ?? dayEntries[0]?.id ?? '')
  const entry = store.get('entries', entryId)
  const [sel, setSel] = useState(entry ? (entry.project_id ? `p:${entry.project_id}` : `c:${entry.category}`) : '')
  const [stage, setStage] = useState(entry?.stage ?? '')
  const [hours, setHours] = useState(entry ? String(entry.hours) : '')
  const [description, setDescription] = useState(entry?.description ?? '')
  const [deliverable, setDeliverable] = useState(entry?.deliverable ?? '')
  const [location, setLocation] = useState(entry?.location ?? u.default_location)
  const [reason, setReason] = useState('')

  const pickEntry = (id: string) => {
    setEntryId(id)
    const e = store.get('entries', id)
    if (e) {
      setSel(e.project_id ? `p:${e.project_id}` : `c:${e.category}`); setStage(e.stage ?? ''); setHours(String(e.hours))
      setDescription(e.description); setDeliverable(e.deliverable); setLocation(e.location)
    }
  }
  const p = sel.startsWith('p:') ? store.get('projects', sel.slice(2)) : undefined
  const projects = assignedProjects(u.id)

  const submit = () => {
    const ok = run(() => requestCorrection({
      kind, date, entry_id: kind === 'add' ? null : entryId || null, reason,
      proposed: kind === 'delete' ? null : {
        project_id: p ? p.id : null, category: p ? null : sel.slice(2) || null, stage: p ? stage : null, hours: Number(hours),
        description, deliverable, location,
      },
    }), 'Correction request sent to Admin')
    if (ok) nav(`/day/${date}`, { replace: true })
  }

  return (
    <Page title="Request Correction" subtitle={fmtLongDay(date)} back>
      <div className="mx-auto max-w-xl space-y-4">
        <Info>The week is locked. Describe the fix — Admin reviews it and applies the change. Every change is recorded in the audit trail.</Info>
        <Segmented value={kind} onChange={setKind} size="sm" options={[
          ...(dayEntries.length ? [{ value: 'edit' as const, label: 'Change entry' }] : []),
          { value: 'add' as const, label: 'Add missing entry' },
          ...(dayEntries.length ? [{ value: 'delete' as const, label: 'Remove entry' }] : []),
        ]} />
        <Card className="space-y-4">
          {kind !== 'add' && (
            <Field label="Entry" required>
              <Select value={entryId} onChange={(e) => pickEntry(e.target.value)}>
                {dayEntries.map((e) => <option key={e.id} value={e.id}>{projectLabel(e)} · {e.stage ?? 'Internal'} · {fmtH(e.hours)}</option>)}
              </Select>
            </Field>
          )}
          {kind !== 'delete' && (
            <>
              <Field label={kind === 'edit' ? 'Corrected project' : 'Project'} required>
                <Select value={sel} onChange={(e) => { setSel(e.target.value); setStage('') }}>
                  <option value="">Select</option>
                  <optgroup label="Your projects">{projects.map((x) => <option key={x.id} value={`p:${x.id}`}>{x.code} — {x.name}</option>)}</optgroup>
                  {entry?.project_id && !projects.some((x) => x.id === entry.project_id) && <option value={`p:${entry.project_id}`}>{projectLabel(entry)}</option>}
                  <optgroup label="Internal">{INTERNAL_CATEGORIES.map((c) => <option key={c} value={`c:${c}`}>{c}</option>)}</optgroup>
                </Select>
              </Field>
              {p && (
                <Field label="Stage" required>
                  <Select value={stage} onChange={(e) => setStage(e.target.value)}>
                    <option value="">Select stage</option>
                    {templateStages(p).map((s) => <option key={s.name}>{s.name}</option>)}
                  </Select>
                </Field>
              )}
              <Field label="Hours" required hint="0.25 – 8, in 15-minute steps">
                <Select value={hours} onChange={(e) => setHours(e.target.value)}>
                  <option value="">Select</option>
                  {Array.from({ length: 32 }, (_, i) => (i + 1) / 4).map((h) => <option key={h} value={h}>{fmtH(h)}</option>)}
                </Select>
              </Field>
              <Field label="Description"><Input maxLength={150} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
              <Field label="Deliverable"><Input maxLength={150} value={deliverable} onChange={(e) => setDeliverable(e.target.value)} /></Field>
              <Field label="Location">
                <Select value={location} onChange={(e) => setLocation(e.target.value)} disabled={!u.location_editable}>
                  {[...new Set([...settings().locations, location])].map((l) => <option key={l}>{l}</option>)}
                </Select>
              </Field>
            </>
          )}
          <Field label="Reason" required hint="e.g. “I forgot to add 3 hours to Wednesday”">
            <Textarea maxLength={250} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </Card>
        <Button size="lg" block onClick={submit}>Submit Request</Button>
        <Button variant="outline" block onClick={() => nav(-1)}>Cancel</Button>
      </div>
    </Page>
  )
}
