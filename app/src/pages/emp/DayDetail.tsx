import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Clock, Lock, Pencil, Plus, Copy, Trash2, ChevronLeft, ChevronRight, FileEdit, Plane, PackageCheck, CloudUpload } from 'lucide-react'
import { Button, Card, Confirm, Empty, Info, Page, Pill, run, useStore } from '../../ui/kit'
import { currentUser, deleteOwnEntry } from '../../lib/actions'
import { addDays, fmtDateTime, fmtLongDay, today } from '../../lib/dates'
import { approvedLeaveOn, entriesOn, fmtH, isDateLocked, lockAt, projectLabel, sumH } from '../../lib/logic'
import { weekStart } from '../../lib/dates'

const DOT = ['#2453e6', '#8b5cf6', '#16a34a', '#f59e0b', '#06b6d4', '#ef4444']

export default function DayDetail() {
  const store = useStore()
  const u = currentUser()!
  const { date = today() } = useParams()
  const nav = useNavigate()
  const [del, setDel] = useState<string | null>(null)
  const entries = entriesOn(u.id, date).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const locked = isDateLocked(date)
  const leave = approvedLeaveOn(u.id, date)
  const future = date > today()
  const corrections = store.all('corrections').filter((c) => c.employee_id === u.id && c.date === date).sort((a, b) => b.created_at.localeCompare(a.created_at))

  return (
    <Page title="Day Detail" back>
      <div className="mx-auto max-w-xl space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={() => nav(`/day/${addDays(date, -1)}`, { replace: true })} className="rounded-lg p-2 hover:bg-white" aria-label="Previous day"><ChevronLeft size={18} /></button>
          <h2 className="text-lg font-bold">{fmtLongDay(date)}</h2>
          <button onClick={() => nav(`/day/${addDays(date, 1)}`, { replace: true })} className="rounded-lg p-2 hover:bg-white" aria-label="Next day"><ChevronRight size={18} /></button>
        </div>

        <div className="flex items-center gap-4 rounded-2xl bg-brand-50 px-5 py-4">
          <Clock size={30} className="text-navy" />
          <div>
            <div className="text-3xl font-bold text-navy">{fmtH(sumH(entries))}</div>
            <div className="text-sm text-[#1f3a8a]">Total Hours{entries.length ? ` · ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}` : ''}</div>
          </div>
          {locked && <span className="ml-auto"><Pill tone="Locked"><Lock size={10} /> Locked</Pill></span>}
        </div>

        {leave && <Info icon={<Plane size={15} className="mt-0.5 shrink-0" />}>On approved {leave.type === 'Half Day' ? `half-day (${leave.session})` : ''} leave — {leave.reason}.</Info>}
        {locked ? (
          <Info tone="amber" icon={<Lock size={15} className="mt-0.5 shrink-0" />}>This week locked on {lockAt(weekStart(date)).toLocaleString()}. Edits now go through Request Correction.</Info>
        ) : !future && (
          <p className="text-xs text-muted">Editable until {lockAt(weekStart(date)).toLocaleString([], { weekday: 'long', hour: 'numeric', minute: '2-digit' })}.</p>
        )}

        <Card title="Work Entries" pad>
          {entries.length === 0 ? (
            <Empty title="No work logged" text={future ? 'This day is in the future.' : leave ? 'You were on leave.' : 'Nothing has been logged for this day yet.'}
              action={!locked && date >= u.join_date && <Button size="sm" icon={<Plus size={14} />} onClick={() => nav(`/add?date=${date}`)}>Add work</Button>} />
          ) : entries.map((e, i) => {
            const pending = store.isPending('entries', e.id)
            return (
              <div key={e.id} className="border-b border-line py-3 last:border-0">
                <div className="flex items-start gap-3">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DOT[i % DOT.length] }} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{projectLabel(e)}</div>
                    <div className="text-xs text-muted">{e.stage ?? 'Internal work'}{e.stage_completed && ' · ✓ stage completed'}</div>
                    <div className="mt-0.5 text-xs text-muted">{e.location}{e.description && ` · ${e.description}`}</div>
                    {e.deliverable && <div className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-700"><PackageCheck size={12} /> {e.deliverable}</div>}
                    {e.updated_by_role === 'admin' && <div className="mt-1 text-[11px] text-violet-700">Modified by Admin — {e.updated_by_name} · {fmtDateTime(e.updated_at)}</div>}
                    {pending && <div className="mt-1"><Pill tone="Pending Sync"><CloudUpload size={10} /> Pending Sync</Pill></div>}
                  </div>
                  <b className="shrink-0 text-[15px]">{fmtH(e.hours)}</b>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 pl-5">
                  {!locked ? (
                    <>
                      <Button size="sm" variant="secondary" icon={<Pencil size={12} />} onClick={() => nav(`/add?edit=${e.id}`)}>Edit</Button>
                      <Button size="sm" variant="ghost" icon={<Trash2 size={12} />} onClick={() => setDel(e.id)}>Delete</Button>
                    </>
                  ) : (
                    <Button size="sm" variant="secondary" icon={<FileEdit size={12} />} onClick={() => nav(`/correction?kind=edit&entry=${e.id}&date=${date}`)}>Request Correction</Button>
                  )}
                  <Button size="sm" variant="ghost" icon={<Copy size={12} />} onClick={() => nav(`/add?copy=${e.id}`)}>Copy</Button>
                </div>
              </div>
            )
          })}
        </Card>

        {corrections.length > 0 && (
          <Card title="Correction requests">
            {corrections.map((c) => (
              <div key={c.id} className="flex items-start justify-between gap-2 border-b border-line py-2 text-sm last:border-0">
                <div><b className="capitalize">{c.kind === 'add' ? 'Add missing entry' : c.kind === 'delete' ? 'Remove entry' : 'Change entry'}</b><div className="text-xs text-muted">{c.reason}</div>{c.admin_comment && <div className="text-xs text-red-600">Admin: {c.admin_comment}</div>}</div>
                <Pill>{c.status}</Pill>
              </div>
            ))}
          </Card>
        )}

        <div className="grid gap-2">
          {locked ? (
            <Button size="lg" icon={<FileEdit size={18} />} onClick={() => nav(`/correction?kind=add&date=${date}`)}>Request Correction</Button>
          ) : date >= u.join_date && (
            <>
              <Button size="lg" icon={<Plus size={18} />} onClick={() => nav(`/add?date=${date}`)}>Add Entry</Button>
              {entries.length > 0 && <Button variant="outline" icon={<Copy size={16} />} onClick={() => nav(`/add?copyDay=${date}`)}>Copy this day to another date</Button>}
            </>
          )}
        </div>
      </div>
      <Confirm open={!!del} title="Delete entry?" text="This removes the entry from your log." danger confirmLabel="Delete" onClose={() => setDel(null)}
        onConfirm={() => { run(() => deleteOwnEntry(del!), 'Entry deleted'); setDel(null) }} />
    </Page>
  )
}
