import { useNavigate } from 'react-router-dom'
import { Plane, History, Download, User, HelpCircle, Bell, ChevronRight, LogOut, CalendarRange, LifeBuoy } from 'lucide-react'
import { Card, Page } from '../../ui/kit'
import { logout } from '../../lib/actions'

export default function More() {
  const nav = useNavigate()
  const items = [
    { icon: <Plane size={18} />, label: 'Apply for Leave', to: '/leave/apply' },
    { icon: <History size={18} />, label: 'Leave History', to: '/leave/history' },
    { icon: <CalendarRange size={18} />, label: 'Week View', to: '/week' },
    { icon: <Download size={18} />, label: 'Data Export', to: '/export' },
    { icon: <LifeBuoy size={18} />, label: 'Helpdesk', to: '/helpdesk' },
    { icon: <HelpCircle size={18} />, label: 'FAQs', to: '/faq' },
    { icon: <Bell size={18} />, label: 'Notifications', to: '/notifications' },
    { icon: <User size={18} />, label: 'Profile & Settings', to: '/profile' },
  ]
  return (
    <Page title="More">
      <Card pad={false}>
        {items.map((i) => (
          <button key={i.to} onClick={() => nav(i.to)} className="flex w-full items-center gap-3 border-b border-line px-4 py-3.5 text-left text-sm font-medium last:border-0">
            <span className="text-brand">{i.icon}</span><span className="flex-1">{i.label}</span><ChevronRight size={16} className="text-muted" />
          </button>
        ))}
        <button onClick={() => { logout(); nav('/login') }} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-red-600">
          <LogOut size={18} /> Switch user / Log out
        </button>
      </Card>
    </Page>
  )
}
