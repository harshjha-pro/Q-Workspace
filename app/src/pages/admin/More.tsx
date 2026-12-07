import { useNavigate } from 'react-router-dom'
import { LayoutTemplate, FileEdit, BarChart3, HelpCircle, Archive, Bell, Settings, ChevronRight, LogOut, CalendarDays } from 'lucide-react'
import { Avatar, Card, Page, useStore } from '../../ui/kit'
import { currentUser, logout } from '../../lib/actions'
import { SyncBadge } from '../../ui/Layout'

export default function AdminMore() {
  useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const items = [
    { icon: <LayoutTemplate size={18} />, label: 'Stage Templates', to: '/admin/templates' },
    { icon: <FileEdit size={18} />, label: 'Correction Requests', to: '/admin/corrections' },
    { icon: <BarChart3 size={18} />, label: 'Project Analytics', to: '/admin/analytics/projects' },
    { icon: <CalendarDays size={18} />, label: 'Employee Calendars', to: '/admin/employees' },
    { icon: <HelpCircle size={18} />, label: 'FAQ Management', to: '/admin/faq' },
    { icon: <Archive size={18} />, label: 'Project Archive & Reports', to: '/admin/archive' },
    { icon: <Bell size={18} />, label: 'Notifications', to: '/notifications' },
    { icon: <Settings size={18} />, label: 'Settings', to: '/admin/settings' },
  ]
  return (
    <Page title="More">
      <Card className="mb-4"><div className="flex items-center gap-3"><Avatar name={u.name} size={44} /><div className="flex-1"><b>{u.name}</b><div className="text-xs text-muted">{u.code} · Admin</div></div><SyncBadge /></div></Card>
      <Card pad={false}>
        {items.map((i) => (
          <button key={i.label} onClick={() => nav(i.to)} className="flex w-full items-center gap-3 border-b border-line px-4 py-3.5 text-left text-sm font-medium last:border-0">
            <span className="text-brand">{i.icon}</span><span className="flex-1">{i.label}</span><ChevronRight size={16} className="text-muted" />
          </button>
        ))}
        <button onClick={() => { logout(); nav('/login') }} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-red-600"><LogOut size={18} /> Switch user / Log out</button>
      </Card>
    </Page>
  )
}
