import { useNavigate } from 'react-router-dom'
import { ChevronRight, Lock, ShieldCheck, WifiOff, RefreshCw, BarChart3, CheckCircle2, Laptop } from 'lucide-react'
import { Avatar, Button, Pill, run, useStore } from '../ui/kit'
import { login } from '../lib/actions'
import { seed } from '../lib/seed'

function Illustration() {
  return (
    <div className="relative mx-auto my-5 h-32 w-56">
      <div className="absolute inset-x-6 bottom-0 h-24 rounded-[40%] bg-brand-50" />
      <Laptop className="absolute bottom-3 left-10 text-navy" size={74} strokeWidth={1.4} />
      <BarChart3 className="absolute bottom-6 right-8 text-brand" size={56} strokeWidth={1.8} />
      <CheckCircle2 className="absolute right-20 top-2 fill-emerald-400 text-white" size={34} />
    </div>
  )
}

export default function Login() {
  const store = useStore()
  const nav = useNavigate()
  const people = [...store.all('employees')].sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === 'admin' ? -1 : 1))
  const admins = people.filter((p) => p.role === 'admin')
  const emps = people.filter((p) => p.role === 'employee')

  const go = (id: string, role: string) => {
    if (run(() => login(id))) nav(role === 'admin' ? '/admin' : '/', { replace: true })
  }

  if (store.status.needsFirstSync) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center bg-white p-8 text-center">
        <WifiOff size={40} className="mb-3 text-muted" />
        <h1 className="text-lg font-bold">Connect to sign in</h1>
        <p className="mt-1 max-w-xs text-sm text-muted">The first sign-in on a device needs an internet connection. After that, you can log work offline.</p>
        {store.status.error && <p className="mt-2 max-w-xs text-xs text-red-600">{store.status.error}</p>}
        <Button className="mt-5" icon={<RefreshCw size={16} />} onClick={() => void store.retryFirstSync(seed)}>Retry</Button>
      </div>
    )
  }

  const Person = ({ p }: { p: (typeof people)[number] }) => {
    const off = p.status !== 'active'
    return (
      <button disabled={off} onClick={() => go(p.id, p.role)}
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white px-3 py-2.5 text-left transition hover:border-brand/40 active:scale-[.99] disabled:opacity-55">
        <Avatar name={p.name} size={38} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">{p.name}</span>
          <span className="block text-xs text-muted">{p.code} · {p.email}</span>
        </span>
        {off ? <Pill tone="Offboarded"><Lock size={10} /> Access revoked</Pill> : <ChevronRight size={18} className="text-muted" />}
      </button>
    )
  }

  return (
    <div className="min-h-full bg-white">
      <div className="safe-t mx-auto max-w-md px-6 pb-10 pt-10">
        <div className="flex flex-col items-center text-center">
          <img src="./icon.svg" alt="" className="h-14 w-14" />
          <div className="mt-2 text-2xl font-extrabold text-navy">Digifluence</div>
          <div className="text-sm text-brand">Work Tracker</div>
          <h1 className="mt-6 text-2xl font-bold text-ink">Welcome Back!</h1>
          <p className="mt-1 text-sm text-muted">Track work. See progress.<br />Improve performance.</p>
        </div>
        <Illustration />
        <p className="mb-3 text-center text-[13px] font-semibold text-ink">Tap your name to log in</p>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><ShieldCheck size={14} /> Admin</div>
        <div className="space-y-2">{admins.map((p) => <Person key={p.id} p={p} />)}</div>
        <div className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-muted">Employees</div>
        <div className="space-y-2">{emps.map((p) => <Person key={p.id} p={p} />)}</div>
        <p className="mt-6 text-center text-xs text-muted">Password sign-in is turned off for this pilot. Tap-to-login identifies you automatically.</p>
      </div>
    </div>
  )
}
