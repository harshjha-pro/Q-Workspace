import { useNavigate, useSearchParams } from 'react-router-dom'
import { Page } from '../../ui/kit'
import { MonthCalendar } from '../../ui/MonthCalendar'
import { currentUser } from '../../lib/actions'
import { monthStart, today } from '../../lib/dates'

export default function CalendarView() {
  const u = currentUser()!
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const month = monthStart(sp.get('m') ?? today())
  return (
    <Page title="Calendar" subtitle="Tap a day to see the full breakdown">
      <div className="mx-auto max-w-xl">
        <MonthCalendar emp={u} month={month} onMonth={(m) => setSp({ m })} onDay={(d) => nav(`/day/${d}`)} />
      </div>
    </Page>
  )
}
