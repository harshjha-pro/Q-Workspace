import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Empty, Modal, Page, Pill, Select, useStore } from '../../ui/kit'
import { MonthCalendar } from '../../ui/MonthCalendar'
import { EditEntryModal } from './Hours'
import { fmtLongDay, monthStart, today } from '../../lib/dates'
import { approvedLeaveOn, entriesOn, fmtH, isDateLocked, projectLabel, sumH } from '../../lib/logic'
import type { WorkEntry } from '../../lib/types'
import { useNavigate } from 'react-router-dom'

export default function EmployeeCalendar() {
  const store = useStore()
  const { id } = useParams()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const month = monthStart(sp.get('m') ?? today())
  const [day, setDay] = useState<string | null>(null)
  const [edit, setEdit] = useState<WorkEntry | null>(null)
  const e = store.get('employees', id)
  if (!e) return <Page title="Calendar" back><Empty title="Employee not found" /></Page>
  const es = day ? entriesOn(e.id, day) : []
  const leave = day ? approvedLeaveOn(e.id, day) : undefined
  return (
    <Page title={`${e.name} — Calendar`} subtitle={`${e.code} · check logs and leave before deciding`} back>
      <div className="mx-auto max-w-xl space-y-3">
        <Select value={e.id} onChange={(x) => nav(`/admin/calendar/${x.target.value}?m=${month}`, { replace: true })}>
          {store.all('employees').filter((x) => x.role === 'employee').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </Select>
        <MonthCalendar emp={e} month={month} onMonth={(m) => setSp({ m })} onDay={setDay} />
      </div>
      <Modal open={!!day} onClose={() => setDay(null)} title={day ? fmtLongDay(day) : ''}>
        <div className="mb-2 flex items-center gap-2 text-sm"><b>{fmtH(sumH(es))}</b> logged{day && isDateLocked(day) && <Pill tone="Locked">Locked</Pill>}{leave && <Pill tone="Open">Leave: {leave.reason}</Pill>}</div>
        {es.length === 0 ? <Empty title="No work logged" /> : es.map((x) => (
          <button key={x.id} onClick={() => setEdit(x)} className="flex w-full items-center justify-between border-b border-line py-2 text-left text-sm last:border-0">
            <span><span className="block font-medium">{projectLabel(x)}</span><span className="text-xs text-muted">{x.stage ?? 'Internal'} · {x.location}</span></span><b>{fmtH(x.hours)}</b>
          </button>
        ))}
      </Modal>
      {edit && <EditEntryModal entry={edit} onClose={() => setEdit(null)} />}
    </Page>
  )
}
