import { useEffect, useState, useSyncExternalStore, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, X, Inbox } from 'lucide-react'
import { store } from '../lib/db'

/** Re-render whenever the store changes. */
export function useStore() {
  useSyncExternalStore(store.subscribe, store.getVersion)
  return store
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

// ---------- layout primitives ----------
export function Page({ title, subtitle, back, actions, children, icon }: { title: string; subtitle?: string; back?: string | boolean; actions?: ReactNode; children: ReactNode; icon?: ReactNode }) {
  const nav = useNavigate()
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 anim-in md:px-6">
      {back && (
        <button onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))} className="mb-2 flex items-center gap-1 text-sm font-medium text-brand">
          <ArrowLeft size={16} /> Back
        </button>
      )}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {icon && <div className="mt-0.5 text-navy">{icon}</div>}
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold leading-tight text-ink">{title}</h1>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  )
}

export function Card({ children, className, title, action, pad = true }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode; pad?: boolean }) {
  return (
    <section className={cx('rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(16,24,64,.04)]', pad && 'p-4', className)}>
      {(title || action) && (
        <div className={cx('mb-3 flex items-center justify-between gap-2', !pad && 'px-4 pt-4')}>
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline'
export function Button({ variant = 'primary', size = 'md', className, icon, children, block, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode; block?: boolean }) {
  const v: Record<BtnVariant, string> = {
    primary: 'bg-navy text-white hover:bg-navy-2 disabled:bg-[#9aa5c4]',
    secondary: 'bg-brand-50 text-brand hover:bg-brand-100',
    outline: 'border border-navy/70 text-navy bg-white hover:bg-brand-50',
    ghost: 'text-brand hover:bg-brand-50',
    danger: 'bg-red-500 text-white hover:bg-red-600',
    success: 'bg-emerald-500 text-white hover:bg-emerald-600',
  }
  const s = { sm: 'h-8 px-3 text-xs rounded-lg', md: 'h-10 px-4 text-sm rounded-xl', lg: 'h-12 px-5 text-[15px] rounded-xl' }[size]
  return (
    <button {...rest} className={cx('inline-flex items-center justify-center gap-1.5 font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60', v[variant], s, block && 'w-full', className)}>
      {icon}
      {children}
    </button>
  )
}

export function Field({ label, required, hint, error, children, className }: { label?: ReactNode; required?: boolean; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      {label && (
        <span className="mb-1.5 block text-[13px] font-semibold text-ink">
          {label} {required && <span className="text-red-500">*</span>}
        </span>
      )}
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  )
}
const wOf = (c?: string) => (c && /(^|\s)!?w-/.test(c) ? '' : 'w-full')
const inputCls = 'rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none transition placeholder:text-[#9aa3bb] focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-[#f3f5fa] disabled:text-muted'
export function Input(p: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cx(inputCls, wOf(p.className), 'h-11', p.className)} />
}
export function Select({ children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...p} className={cx(inputCls, wOf(p.className), 'h-11 appearance-none bg-[url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%236b7591%27 stroke-width=%272.5%27><path d=%27m6 9 6 6 6-6%27/></svg>")] bg-[length:14px] bg-[right_12px_center] bg-no-repeat pr-9', p.className)}>
      {children}
    </select>
  )
}
export function Textarea(p: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...p} className={cx(inputCls, wOf(p.className), 'py-2.5', p.className)} />
}

export function Segmented<T extends string>({ value, onChange, options, className, size = 'md' }: { value: T; onChange: (v: T) => void; options: (T | { value: T; label: ReactNode })[]; className?: string; size?: 'sm' | 'md' }) {
  return (
    <div className={cx('flex flex-wrap gap-2', className)}>
      {options.map((o) => {
        const val = typeof o === 'string' ? o : o.value
        const label = typeof o === 'string' ? o : o.label
        const on = val === value
        return (
          <button type="button" key={val} onClick={() => onChange(val)}
            className={cx('rounded-xl border font-semibold transition', size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-[13px]', on ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-brand/40')}>
            {label}
          </button>
        )
      })}
    </div>
  )
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: ReactNode }[] }) {
  return (
    <div className="no-scrollbar mb-4 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button key={t.value} onClick={() => onChange(t.value)}
          className={cx('-mb-px shrink-0 border-b-2 px-3 py-2.5 text-[13px] font-semibold transition', value === t.value ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink')}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

const PILL: Record<string, string> = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Rejected: 'bg-red-50 text-red-600 ring-red-200',
  Open: 'bg-blue-50 text-blue-700 ring-blue-200',
  'In Progress': 'bg-amber-50 text-amber-700 ring-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Closed: 'bg-slate-100 text-slate-600 ring-slate-200',
  Active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Offboarded: 'bg-slate-100 text-slate-500 ring-slate-200',
  Archived: 'bg-slate-100 text-slate-600 ring-slate-200',
  'On Track': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'At Risk': 'bg-amber-50 text-amber-700 ring-amber-200',
  'Over Budget': 'bg-red-50 text-red-600 ring-red-200',
  Completed: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Locked: 'bg-slate-100 text-slate-600 ring-slate-200',
  'Pending Sync': 'bg-orange-50 text-orange-700 ring-orange-200',
  High: 'bg-red-50 text-red-600 ring-red-200',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-200',
  Low: 'bg-slate-100 text-slate-600 ring-slate-200',
}
export function Pill({ children, tone }: { children: ReactNode; tone?: string }) {
  const key = tone ?? (typeof children === 'string' ? children : '')
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', PILL[key] ?? 'bg-brand-50 text-brand ring-brand-100')}>{children}</span>
}

const AV = ['#2453e6', '#0ea5e9', '#16a34a', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']
export function Avatar({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0)
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white', className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: AV[h % AV.length] }}>
      {initials}
    </span>
  )
}

export function Empty({ title, text, icon, action }: { title: string; text?: string; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand">{icon ?? <Inbox size={26} />}</div>
      <p className="font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Stat({ icon, value, label, tone = 'brand', onClick }: { icon: ReactNode; value: ReactNode; label: string; tone?: 'brand' | 'violet' | 'green' | 'amber' | 'red' | 'sky'; onClick?: () => void }) {
  const t = { brand: 'bg-brand-50 text-brand', violet: 'bg-violet-50 text-violet-600', green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', red: 'bg-red-50 text-red-500', sky: 'bg-sky-50 text-sky-600' }[tone]
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className="rounded-2xl border border-line bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(16,24,64,.04)] disabled:cursor-default">
      <span className={cx('mb-2 flex h-9 w-9 items-center justify-center rounded-xl', t)}>{icon}</span>
      <div className="text-[22px] font-bold leading-none text-ink">{value}</div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </button>
  )
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={cx('anim-in flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="text-base font-bold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-bg" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="scroll-thin overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="safe-b flex gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

// ---------- toast & confirm ----------
type Toast = { id: number; text: string; tone: 'ok' | 'err' | 'warn' }
let toasts: Toast[] = []
const toastListeners = new Set<() => void>()
export function toast(text: string, tone: Toast['tone'] = 'ok') {
  const t = { id: Date.now() + Math.random(), text, tone }
  toasts = [...toasts, t]
  toastListeners.forEach((l) => l())
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id)
    toastListeners.forEach((l) => l())
  }, tone === 'err' ? 4500 : 2800)
}
export function Toaster() {
  const list = useSyncExternalStore((l) => { toastListeners.add(l); return () => toastListeners.delete(l) }, () => toasts)
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4">
      {list.map((t) => (
        <div key={t.id} className={cx('anim-in pointer-events-auto max-w-sm rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg', t.tone === 'ok' ? 'bg-navy' : t.tone === 'warn' ? 'bg-amber-600' : 'bg-red-600')}>
          {t.text}
        </div>
      ))}
    </div>
  )
}
export function run(fn: () => void, ok?: string) {
  try {
    fn()
    if (ok) toast(ok)
    return true
  } catch (e) {
    toast((e as Error).message, 'err')
    return false
  }
}

export function Confirm({ open, title, text, confirmLabel = 'Confirm', danger, onConfirm, onClose, children }: { open: boolean; title: string; text: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onClose: () => void; children?: ReactNode }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<><Button variant="outline" block onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} block onClick={onConfirm}>{confirmLabel}</Button></>}>
      <div className="text-sm text-muted">{text}</div>
      {children}
    </Modal>
  )
}

export function Pager({ page, pages, onPage, total, size }: { page: number; pages: number; onPage: (p: number) => void; total: number; size: number }) {
  if (total === 0) return null
  return (
    <div className="mt-3 flex items-center justify-between text-xs text-muted">
      <span>Showing {Math.min(total, (page - 1) * size + 1)}–{Math.min(total, page * size)} of {total}</span>
      <div className="flex items-center gap-1">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-lg p-1.5 hover:bg-bg disabled:opacity-30"><ChevronLeft size={16} /></button>
        <span className="rounded-lg bg-navy px-2.5 py-1 font-semibold text-white">{page}</span>
        <span>/ {pages}</span>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-lg p-1.5 hover:bg-bg disabled:opacity-30"><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}
export function usePaged<T>(rows: T[], size = 10) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const p = Math.min(page, pages)
  return { slice: rows.slice((p - 1) * size, p * size), pager: <Pager page={p} pages={pages} onPage={setPage} total={rows.length} size={size} />, setPage }
}

export function Row({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <div onClick={onClick} className={cx('flex items-center gap-3 border-b border-line px-1 py-3 last:border-0', onClick && 'cursor-pointer active:bg-bg', className)}>
      {children}
    </div>
  )
}

export function Info({ children, tone = 'blue', icon }: { children: ReactNode; tone?: 'blue' | 'amber' | 'red' | 'green'; icon?: ReactNode }) {
  const t = { blue: 'bg-brand-50 text-[#1f3a8a] border-brand-100', amber: 'bg-amber-50 text-amber-800 border-amber-200', red: 'bg-red-50 text-red-700 border-red-200', green: 'bg-emerald-50 text-emerald-800 border-emerald-200' }[tone]
  return <div className={cx('flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[13px]', t)}>{icon}<div className="min-w-0 flex-1">{children}</div></div>
}

export function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      className={cx('relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50', checked ? 'bg-brand' : 'bg-[#cfd6e6]')}>
      <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition', checked ? 'left-[22px]' : 'left-0.5')} />
    </button>
  )
}

export function Progress({ value, color = '#2453e6', className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cx('h-2 overflow-hidden rounded-full bg-[#e8ecf5]', className)}>
      <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color }} />
    </div>
  )
}
