import { useNavigate } from 'react-router-dom'
import { Bell, AlertTriangle, CheckCheck } from 'lucide-react'
import { Button, Card, Empty, Page, cx, useStore } from '../ui/kit'
import { currentUser, markAllRead } from '../lib/actions'
import { computedReminders } from '../lib/reminders'
import { timeAgo } from '../lib/dates'

export default function Notifications() {
  const store = useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const list = store.all('notifications').filter((n) => n.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 60)
  const rem = computedReminders(u)
  const open = (id: string, link: string) => {
    const n = store.get('notifications', id)
    if (n && !n.read) store.upsert('notifications', { ...n, read: true })
    nav(link)
  }
  return (
    <Page title="Notifications" subtitle="Only the things worth knowing" back actions={list.some((n) => !n.read) && <Button size="sm" variant="secondary" icon={<CheckCheck size={14} />} onClick={() => markAllRead(u.id)}>Mark all read</Button>}>
      {rem.length > 0 && (
        <Card title="Reminders" className="mb-4">
          <div className="space-y-2">
            {rem.map((r) => (
              <button key={r.id} onClick={() => nav(r.link)} className={cx('flex w-full items-start gap-3 rounded-xl border p-3 text-left', r.tone === 'red' ? 'border-red-200 bg-red-50' : r.tone === 'amber' ? 'border-amber-200 bg-amber-50' : 'border-brand-100 bg-brand-50')}>
                <AlertTriangle size={18} className={r.tone === 'red' ? 'text-red-500' : r.tone === 'amber' ? 'text-amber-600' : 'text-brand'} />
                <span><span className="block text-sm font-semibold">{r.title}</span><span className="block text-xs text-muted">{r.body}</span></span>
              </button>
            ))}
          </div>
        </Card>
      )}
      <Card pad={false}>
        {list.length === 0 ? <Empty title="You're all caught up" icon={<Bell size={24} />} /> : list.map((n) => (
          <button key={n.id} onClick={() => open(n.id, n.link)} className="flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-bg">
            <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand')} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{n.title}</span>
              <span className="block text-xs text-muted">{n.body}</span>
              <span className="mt-0.5 block text-[11px] text-muted">{timeAgo(n.created_at)}</span>
            </span>
          </button>
        ))}
      </Card>
    </Page>
  )
}
