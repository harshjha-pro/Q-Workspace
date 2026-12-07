import { Card, Empty, Page, Avatar, useStore } from '../../ui/kit'
import { BadgeTile, BADGE_STYLE } from '../../ui/badges'
import { currentUser } from '../../lib/actions'
import { fmtDate } from '../../lib/dates'
import { BADGES } from '../../lib/types'
import { Sparkles } from 'lucide-react'

export default function Achievements() {
  const store = useStore()
  const u = currentUser()!
  const list = store.all('applause').filter((a) => a.employee_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const counts = new Map<string, number>()
  for (const a of list) if (a.badge) counts.set(a.badge, (counts.get(a.badge) || 0) + 1)
  return (
    <Page title="Achievements & Applause" subtitle="Your milestones and appreciation">
      {list.length === 0 ? (
        <Card><Empty title="Your recognitions will show up here" text="Applause and badges from your team appear on this page." icon={<Sparkles size={24} />} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Badges">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {BADGES.map((b) => <BadgeTile key={b} name={b} count={counts.get(b)} earned={counts.has(b)} />)}
            </div>
            <p className="mt-3 text-xs text-muted">Badges celebrate contributions — they're never a rating or ranking.</p>
          </Card>
          <Card title="Recent Applause">
            {list.map((a) => (
              <div key={a.id} className="flex items-start gap-3 border-b border-line py-3 last:border-0">
                {a.badge ? <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${BADGE_STYLE[a.badge]?.bg} ${BADGE_STYLE[a.badge]?.fg} [&_svg]:h-[18px] [&_svg]:w-[18px]`}>{BADGE_STYLE[a.badge]?.icon}</span> : <Avatar name={a.from_name} size={36} />}
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{a.message}</div>
                  {a.badge && <div className="text-xs font-medium text-brand">Badge: {a.badge}</div>}
                  <div className="text-xs text-muted">{a.from_name} · {fmtDate(a.created_at.slice(0, 10), true)}</div>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}
    </Page>
  )
}
