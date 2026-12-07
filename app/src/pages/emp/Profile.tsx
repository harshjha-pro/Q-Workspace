import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock, LogOut } from 'lucide-react'
import { Avatar, Button, Card, Info, Page, run, useStore, cx } from '../../ui/kit'
import { currentUser, logout, updateOwnLocation } from '../../lib/actions'
import { fmtDate } from '../../lib/dates'
import { assignedProjects, settings } from '../../lib/logic'
import { SyncBadge } from '../../ui/Layout'

export default function Profile() {
  useStore()
  const u = currentUser()!
  const nav = useNavigate()
  const [loc, setLoc] = useState(u.default_location)
  const locs = [...new Set([...settings().locations, u.default_location])]
  return (
    <Page title="Profile & Settings" subtitle="Manage your profile and preferences" back>
      <div className="mx-auto max-w-xl space-y-4">
        <Card>
          <div className="flex items-center gap-4">
            <Avatar name={u.name} size={56} />
            <div><div className="text-lg font-bold">{u.name}</div><div className="text-sm text-muted">{u.email}</div></div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-muted">Employee ID</dt><dd className="font-semibold">{u.code}</dd></div>
            <div><dt className="text-xs text-muted">Joined</dt><dd className="font-semibold">{fmtDate(u.join_date, true)}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-muted">Assigned projects</dt><dd className="font-semibold">{assignedProjects(u.id).map((p) => p.code).join(', ') || 'Allocations pending'}</dd></div>
          </dl>
        </Card>
        <Card title="Default Work Location">
          <div className="space-y-2">
            {locs.map((l) => (
              <label key={l} className={cx('flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm', loc === l ? 'border-brand bg-brand-50' : 'border-line', !u.location_editable && 'opacity-60')}>
                <input type="radio" name="loc" checked={loc === l} disabled={!u.location_editable} onChange={() => setLoc(l)} className="accent-[#2453e6]" /> {l}
              </label>
            ))}
          </div>
          {u.location_editable ? (
            <Button className="mt-3" block disabled={loc === u.default_location} onClick={() => run(() => updateOwnLocation(loc), 'Default location saved')}>Save</Button>
          ) : (
            <div className="mt-3"><Info icon={<Lock size={14} className="mt-0.5 shrink-0" />}>Set by Admin — work location can't be changed here.</Info></div>
          )}
        </Card>
        <Card title="Account & Security">
          <div className="flex items-center justify-between text-sm"><span>Sync status</span><SyncBadge /></div>
          <p className="mt-3 text-xs text-muted">Tap-to-login is enabled for this pilot, so there's no password to change yet.</p>
          <Button variant="outline" block className="mt-3" icon={<LogOut size={16} />} onClick={() => { logout(); nav('/login') }}>Switch user / Log out</Button>
        </Card>
      </div>
    </Page>
  )
}
