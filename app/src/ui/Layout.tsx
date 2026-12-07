import { useMemo, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Home, CalendarDays, BarChart3, Trophy, LifeBuoy, MoreHorizontal, Bell, LayoutDashboard, Users, FolderKanban,
  Link2, Clock, Plane, GanttChart, Settings, Plus, CloudOff, Cloud, RefreshCw, LogOut, User,
} from 'lucide-react'
import { Avatar, cx, useStore } from './kit'
import { currentUser, logout } from '../lib/actions'
import { computedReminders } from '../lib/reminders'

export function Logo({ dark = false, small = false }: { dark?: boolean; small?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <img src="./icon.svg" alt="" className={small ? 'h-7 w-7' : 'h-9 w-9'} />
      {!small && (
        <div className="leading-tight">
          <div className={cx('text-[15px] font-bold', dark ? 'text-white' : 'text-ink')}>Digifluence</div>
          <div className={cx('text-[10px]', dark ? 'text-white/70' : 'text-muted')}>Work Tracker</div>
        </div>
      )}
    </div>
  )
}

type NavItem = { to: string; label: string; icon: ReactNode; end?: boolean; match?: string[] }

const EMP_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: <Home size={20} />, end: true, match: ['/week', '/add', '/day', '/correction'] },
  { to: '/projects', label: 'Projects', icon: <FolderKanban size={20} />, match: ['/projects', '/helpdesk', '/faq'] },
  { to: '/calendar', label: 'Calendar', icon: <CalendarDays size={20} />, match: ['/calendar', '/analytics'] },
  { to: '/achievements', label: 'Awards', icon: <Trophy size={20} /> },
  { to: '/more', label: 'More', icon: <MoreHorizontal size={20} />, match: ['/more', '/leave', '/export', '/profile', '/notifications'] },
]
/** Screens that share one bottom tab: a pill switcher is shown on their top-level pages. */
const EMP_GROUPS: { to: string; label: string; icon: ReactNode; paths: string[] }[][] = [
  [{ to: '/projects', label: 'Projects', icon: <FolderKanban size={15} />, paths: ['/projects'] }, { to: '/helpdesk', label: 'Helpdesk', icon: <LifeBuoy size={15} />, paths: ['/helpdesk', '/faq'] }],
  [{ to: '/calendar', label: 'Calendar', icon: <CalendarDays size={15} />, paths: ['/calendar'] }, { to: '/analytics', label: 'Analytics', icon: <BarChart3 size={15} />, paths: ['/analytics'] }],
]

function GroupTabs({ path }: { path: string }) {
  const nav = useNavigate()
  const group = EMP_GROUPS.find((g) => g.some((t) => t.paths.includes(path)))
  if (!group) return null
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-3 md:px-6">
      <div className="flex rounded-2xl bg-[#e8ecf5] p-1">
        {group.map((t) => {
          const on = t.paths.includes(path)
          return (
            <button key={t.to} onClick={() => nav(t.to)} className={cx('flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-semibold transition', on ? 'bg-white text-navy shadow-sm' : 'text-muted')}>
              {t.icon}{t.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Home', icon: <LayoutDashboard size={20} />, end: true },
  { to: '/admin/employees', label: 'People', icon: <Users size={20} />, match: ['/admin/employees', '/admin/calendar'] },
  { to: '/admin/projects', label: 'Projects', icon: <FolderKanban size={20} />, match: ['/admin/projects', '/admin/templates', '/admin/archive'] },
  { to: '/admin/assignments', label: 'Assign', icon: <Link2 size={20} /> },
  { to: '/admin/hours', label: 'Hours', icon: <Clock size={20} />, match: ['/admin/hours', '/admin/corrections'] },
  { to: '/admin/leave', label: 'Leave', icon: <Plane size={20} /> },
  { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 size={20} /> },
  { to: '/admin/gantt', label: 'Gantt', icon: <GanttChart size={20} /> },
  { to: '/admin/achievements', label: 'Awards', icon: <Trophy size={20} /> },
  { to: '/admin/helpdesk', label: 'Helpdesk', icon: <LifeBuoy size={20} />, match: ['/admin/helpdesk', '/admin/faq'] },
  { to: '/admin/settings', label: 'Settings', icon: <Settings size={20} /> },
  { to: '/admin/more', label: 'More', icon: <MoreHorizontal size={20} />, match: ['/admin/more', '/admin/profile'] },
]

export function SyncBadge() {
  const s = useStore().status
  if (s.mode === 'local') return <span title="Local mode: data is stored on this device only" className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"><CloudOff size={12} /> Local</span>
  if (!s.online) return <span title="Offline — changes will sync automatically" className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700"><CloudOff size={12} /> Offline{s.pending ? ` · ${s.pending}` : ''}</span>
  if (s.syncing || s.pending) return <span title="Syncing" className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand"><RefreshCw size={12} className="animate-spin" /> {s.pending ? `Sync ${s.pending}` : 'Sync'}</span>
  if (s.error) return <span title={s.error} className="flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600"><CloudOff size={12} /> Sync error</span>
  return <span title={`Synced ${s.lastSync ? new Date(s.lastSync).toLocaleTimeString() : ''}`} className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"><Cloud size={12} /> Synced</span>
}

export default function Layout({ admin }: { admin?: boolean }) {
  const store = useStore()
  const user = currentUser()
  const nav = useNavigate()
  const loc = useLocation()
  const [menu, setMenu] = useState(false)
  const items = admin ? ADMIN_NAV : EMP_NAV
  const unread = useMemo(() => (user ? store.all('notifications').filter((n) => n.user_id === user.id && !n.read).length : 0), [store, user, store.getVersion()])
  const reminders = user ? computedReminders(user).length : 0
  if (!user) return null

  const isActive = (it: NavItem) => {
    const p = loc.pathname
    if (it.end && p === it.to) return true
    return (it.match ?? (it.end ? [] : [it.to])).some((m) => p === m || p.startsWith(m + '/'))
  }

  return (
    <div className="flex h-full">
      {/* side rail */}
      <aside className={cx('safe-t w-[68px] shrink-0 flex-col bg-navy md:flex md:w-[208px]', admin ? 'flex' : 'hidden')}>
        <div className="flex h-14 items-center justify-center md:justify-start md:px-4">
          <span className="md:hidden"><Logo small /></span>
          <span className="hidden md:block"><Logo dark /></span>
        </div>
        <nav className="no-scrollbar flex-1 space-y-1 overflow-y-auto px-1.5 py-2 md:px-3">
          {items.map((it) => (
            <NavLink key={it.to} to={it.to} end={it.end}
              className={() => cx('flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[10px] font-medium transition md:flex-row md:gap-3 md:px-3 md:text-[13px]',
                isActive(it) ? 'bg-brand text-white shadow-[0_4px_12px_rgba(36,83,230,.35)]' : 'text-white/70 hover:bg-white/10 hover:text-white')}>
              {it.icon}
              <span className="max-w-full truncate">{it.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="safe-b flex justify-center p-3 md:justify-start">
          <button onClick={() => nav(admin ? '/admin/more' : '/profile')} className="flex items-center gap-2 rounded-xl text-left text-white/90 md:w-full md:p-1.5 md:hover:bg-white/10">
            <Avatar name={user.name} size={34} className="ring-2 ring-white/30" />
            <span className="hidden min-w-0 md:block">
              <span className="block truncate text-[13px] font-semibold">{user.name}</span>
              <span className="block text-[11px] capitalize text-white/60">{user.role}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="safe-t sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
          <div className="flex h-14 items-center gap-2 px-4 md:px-6">
            {!admin && <img src="./icon.svg" alt="" className="h-7 w-7 md:hidden" />}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-bold text-ink md:hidden">Digifluence <span className="font-normal text-muted">Work Tracker</span></div>
              <div className="hidden text-[13px] text-muted md:block">{admin ? 'Admin workspace' : 'Employee workspace'}</div>
            </div>
            <SyncBadge />
            <button onClick={() => nav('/notifications')} className="relative rounded-xl p-2 text-ink hover:bg-bg" aria-label="Notifications">
              <Bell size={20} />
              {unread + reminders > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">{unread + reminders}</span>}
            </button>
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} aria-label="Account"><Avatar name={user.name} size={32} /></button>
              {menu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />
                  <div className="anim-in absolute right-0 top-10 z-50 w-56 rounded-2xl border border-line bg-white p-2 shadow-xl">
                    <div className="border-b border-line px-3 pb-2 pt-1">
                      <div className="text-sm font-semibold">{user.name}</div>
                      <div className="text-xs text-muted">{user.code} · <span className="capitalize">{user.role}</span></div>
                    </div>
                    <button onClick={() => { setMenu(false); nav(admin ? '/admin/more' : '/profile') }} className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-bg"><User size={16} /> {admin ? 'More' : 'Profile & Settings'}</button>
                    <button onClick={() => { logout(); nav('/login') }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} /> Switch user / Log out</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className={'scroll-thin flex-1 overflow-y-auto'} id="main">
          {!admin && <GroupTabs path={loc.pathname} />}
          <Outlet />
        </main>
        {!admin && (
          <nav className="safe-b z-30 shrink-0 border-t border-line bg-white md:hidden" aria-label="Main">
            <div className="flex">
              {items.map((it) => {
                const on = isActive(it)
                return (
                  <NavLink key={it.to} to={it.to} end={it.end} className={cx('relative flex flex-1 flex-col items-center gap-0.5 pb-2 pt-2.5 text-[10.5px] font-semibold', on ? 'text-brand' : 'text-muted')}>
                    {on && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-brand" />}
                    {it.icon}
                    <span>{it.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </nav>
        )}
        {!admin && !loc.pathname.startsWith('/add') && (
          <button onClick={() => nav('/add')} aria-label="Add Work"
            className="fixed bottom-[84px] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-white shadow-[0_8px_24px_rgba(20,35,94,.45)] active:scale-95 md:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
            <Plus size={26} />
          </button>
        )}
      </div>
    </div>
  )
}
