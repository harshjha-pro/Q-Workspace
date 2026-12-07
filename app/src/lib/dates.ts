// All dates are plain 'YYYY-MM-DD' strings in the organization's single timezone (device local time).
const pad = (n: number) => String(n).padStart(2, '0')

export function toStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export function parse(s: string) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function today() {
  return toStr(new Date())
}
export function addDays(s: string, n: number) {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return toStr(d)
}
export function addMonths(s: string, n: number) {
  const d = parse(s)
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  return toStr(d)
}
/** Monday=0 … Sunday=6 */
export function dow(s: string) {
  return (parse(s).getDay() + 6) % 7
}
export function weekStart(s: string) {
  return addDays(s, -dow(s))
}
export function weekDays(start: string, withWeekend: boolean) {
  return Array.from({ length: withWeekend ? 7 : 5 }, (_, i) => addDays(start, i))
}
export function isWeekend(s: string) {
  return dow(s) >= 5
}
export function monthStart(s: string) {
  return s.slice(0, 8) + '01'
}
export function monthEnd(s: string) {
  const d = parse(monthStart(s))
  d.setMonth(d.getMonth() + 1)
  d.setDate(0)
  return toStr(d)
}
export function daysBetween(a: string, b: string) {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000)
}
export function range(from: string, to: string) {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}
export function quarterStart(s: string) {
  const d = parse(s)
  return toStr(new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1))
}
export function quarterEnd(s: string) {
  const d = parse(s)
  return toStr(new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3 + 3, 0))
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DOWL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const DOW_SHORT = DOW
export const DOW_LONG = DOWL

export function fmtDate(s: string | null | undefined, withYear = false) {
  if (!s) return '—'
  const d = parse(s.slice(0, 10))
  return `${MON[d.getMonth()]} ${d.getDate()}${withYear ? ', ' + d.getFullYear() : ''}`
}
export function fmtDay(s: string) {
  const d = parse(s)
  return `${DOW[dow(s)]}, ${MON[d.getMonth()]} ${d.getDate()}`
}
export function fmtLongDay(s: string) {
  const d = parse(s)
  return `${DOW[dow(s)]}, ${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}
export function fmtMonth(s: string) {
  const d = parse(s)
  return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()]} ${d.getFullYear()}`
}
export function fmtMonthShort(s: string) {
  const d = parse(s)
  return `${MON[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`
}
export function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return '—'
  const d = new Date(iso)
  let h = d.getHours()
  const ap = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${h}:${pad(d.getMinutes())} ${ap}`
}
export function fmtTime(t: string) {
  const [H, M] = t.split(':').map(Number)
  return `${H % 12 || 12}:${pad(M)} ${H >= 12 ? 'PM' : 'AM'}`
}
export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  const d = Math.floor(s / 86400)
  return d === 1 ? 'yesterday' : `${d} days ago`
}
export function fmtRange(a: string, b: string) {
  if (a === b) return fmtDate(a, true)
  return `${fmtDate(a)} – ${fmtDate(b, true)}`
}
