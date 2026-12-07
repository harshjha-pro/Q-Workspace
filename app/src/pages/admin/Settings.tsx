import { useState } from 'react'
import { Settings as Cog, Plus, X, RefreshCw, Lock } from 'lucide-react'
import { Button, Card, Field, Info, Input, Page, Pill, Select, Tabs, Toggle, run, toast, useStore } from '../../ui/kit'
import { extendCutoff, saveSettings } from '../../lib/actions'
import { getCloudConfig, setCloudConfig } from '../../lib/db'
import { addDays, DOW_LONG, fmtDate, fmtDateTime, fmtTime, today, weekStart } from '../../lib/dates'
import { DEFAULT_SETTINGS, baseLockAt, isWeekLocked, lockAt, settings } from '../../lib/logic'
import type { OrgSettings } from '../../lib/types'

export default function SettingsPage() {
  const store = useStore()
  const [tab, setTab] = useState<'org' | 'tracker' | 'notif' | 'cloud'>('org')
  const [s, setS] = useState<OrgSettings>(settings())
  const [newLoc, setNewLoc] = useState('')
  const ws = weekStart(today())
  const weeks = [0, 1, 2, 3, 4].map((n) => addDays(ws, -7 * n))
  const [extWeek, setExtWeek] = useState(weeks.find((w) => isWeekLocked(w)) ?? ws)
  const [extUntil, setExtUntil] = useState(() => { const d = new Date(Date.now() + 2 * 86400000); d.setMinutes(0, 0, 0); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) })
  const [extReason, setExtReason] = useState('')
  const cfg = getCloudConfig()
  const [url, setUrl] = useState(cfg?.url ?? '')
  const [key, setKey] = useState(cfg?.key ?? '')
  const save = () => run(() => saveSettings(s), 'Settings saved')
  const preview = baseLockAt(ws, s)

  return (
    <Page title="Settings" subtitle="Configure system preferences" icon={<Cog size={22} />}>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'org', label: 'Organization' }, { value: 'tracker', label: 'Work Tracker' }, { value: 'notif', label: 'Notifications' }, { value: 'cloud', label: 'Cloud Sync' }]} />
      <div className="mx-auto max-w-2xl space-y-4">
        {tab === 'org' && (
          <>
            <Card title="Organization" className="space-y-3">
              <Field label="Organization name"><Input value={s.org_name} onChange={(e) => setS({ ...s, org_name: e.target.value })} /></Field>
              <Field label="Default work location" hint="Used for newly added employees. Per-employee location and override are set in Employee Details.">
                <Select value={s.default_location} onChange={(e) => setS({ ...s, default_location: e.target.value })}>{s.locations.map((l) => <option key={l}>{l}</option>)}</Select>
              </Field>
            </Card>
            <Card title="Work location options">
              <div className="flex flex-wrap gap-2">
                {s.locations.map((l) => (
                  <span key={l} className="flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-3 pr-1.5 text-sm font-medium text-brand">{l}
                    <button disabled={s.locations.length <= 1} onClick={() => setS({ ...s, locations: s.locations.filter((x) => x !== l), default_location: s.default_location === l ? s.locations.find((x) => x !== l)! : s.default_location })} className="rounded-full p-0.5 hover:bg-white disabled:opacity-30" aria-label={`Remove ${l}`}><X size={13} /></button>
                  </span>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <Input placeholder="Add location" value={newLoc} onChange={(e) => setNewLoc(e.target.value)} />
                <Button variant="secondary" icon={<Plus size={14} />} disabled={!newLoc.trim() || s.locations.includes(newLoc.trim())} onClick={() => { setS({ ...s, locations: [...s.locations, newLoc.trim()] }); setNewLoc('') }}>Add</Button>
              </div>
              <p className="mt-2 text-xs text-muted">At least one option must remain.</p>
            </Card>
          </>
        )}
        {tab === 'tracker' && (
          <>
            <Card title="Weekly Cutoff" className="space-y-3">
              <p className="text-sm text-muted">After this moment, the week's entries become read-only for employees (Admin can still edit).</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Cutoff Day"><Select value={s.cutoff_day} onChange={(e) => setS({ ...s, cutoff_day: Number(e.target.value) })}>{DOW_LONG.map((d, i) => <option key={d} value={i}>{d}</option>)}</Select></Field>
                <Field label="Cutoff Time"><Input type="time" value={s.cutoff_time} onChange={(e) => setS({ ...s, cutoff_time: e.target.value })} /></Field>
              </div>
              <Info icon={<Lock size={14} className="mt-0.5 shrink-0" />}>This week (from {fmtDate(ws)}) would lock on <b>{preview.toLocaleString([], { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</b>. Fri–Sun cutoffs lock the same week; Mon–Thu cutoffs lock the previous week.</Info>
            </Card>
            <Card title="Extend weekly cutoff (one-off)" className="space-y-3">
              <p className="text-sm text-muted">Re-opens one specific week until a new deadline. It isn't a permanent schedule change.</p>
              <Field label="Week">
                <Select value={extWeek} onChange={(e) => setExtWeek(e.target.value)}>
                  {weeks.map((w) => <option key={w} value={w}>{fmtDate(w)} – {fmtDate(addDays(w, 6), true)} · {isWeekLocked(w) ? 'locked' : `locks ${lockAt(w).toLocaleDateString()}`}</option>)}
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Editable until"><Input type="datetime-local" value={extUntil} onChange={(e) => setExtUntil(e.target.value)} /></Field>
                <Field label="Reason"><Input value={extReason} onChange={(e) => setExtReason(e.target.value)} placeholder="e.g. Client audit" /></Field>
              </div>
              <Button onClick={() => run(() => extendCutoff(extWeek, new Date(extUntil).toISOString(), extReason), 'Week re-opened — employees notified')}>Extend Cutoff</Button>
              {store.all('cutoff_extensions').length > 0 && (
                <div className="border-t border-line pt-2">
                  {[...store.all('cutoff_extensions')].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6).map((x) => (
                    <div key={x.id} className="flex items-center justify-between py-1 text-xs"><span>Week of {fmtDate(x.week_start, true)} → {fmtDateTime(x.until)}{x.reason && ` · ${x.reason}`}</span><Pill>{new Date(x.until) > new Date() ? 'Open' : 'Expired'}</Pill></div>
                  ))}
                </div>
              )}
            </Card>
            <Card title="Allocation thresholds (system-defined)">
              <div className="grid grid-cols-2 gap-2 text-sm">
                {[['70%', 'Normal', 'bg-emerald-50'], ['85%', 'Approaching Allocation', 'bg-amber-50'], ['100%', 'Allocation Reached', 'bg-orange-50'], ['110%+', 'Significant Overrun', 'bg-red-50']].map(([p, l, c]) => (
                  <div key={p} className={`rounded-xl p-2.5 ${c}`}><b>{p}</b><div className="text-xs">{l}</div></div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Management signals only — employees are never blocked from logging time. Health: On Track below 100%, At Risk 100–110%, Over Budget at 110%+.</p>
            </Card>
            <Card title="Other rules" className="space-y-3">
              <Field label="Retroactive leave window (days)" hint="How far back employees may request leave"><Input type="number" min={0} value={s.retro_leave_days} onChange={(e) => setS({ ...s, retro_leave_days: Number(e.target.value) })} /></Field>
              <Field label="Flag tickets open longer than (days)"><Input type="number" min={1} value={s.ticket_flag_days} onChange={(e) => setS({ ...s, ticket_flag_days: Number(e.target.value) })} /></Field>
              <div className="flex items-center justify-between"><span className="text-sm">Show weekend in Week View by default</span><Toggle checked={s.show_weekend} onChange={(v) => setS({ ...s, show_weekend: v })} /></div>
            </Card>
          </>
        )}
        {tab === 'notif' && (
          <Card title="Notifications" className="space-y-3">
            <p className="text-sm text-muted">Kept minimal: lock reminder, missing entries, applause received, and projects approaching allocation.</p>
            <Field label="Remind employees before the weekly lock (hours)"><Input type="number" min={1} max={168} value={s.lock_reminder_hours} onChange={(e) => setS({ ...s, lock_reminder_hours: Number(e.target.value) })} /></Field>
          </Card>
        )}
        {tab === 'cloud' && (
          <Card title="Cloud Sync (Supabase)" className="space-y-3">
            <div className="flex items-center gap-2 text-sm">Mode: <Pill>{store.status.mode === 'cloud' ? 'Cloud' : 'Local only'}</Pill>{store.status.lastSync && <span className="text-xs text-muted">last sync {fmtDateTime(store.status.lastSync)}</span>}</div>
            {store.status.error && <Info tone="red">{store.status.error}</Info>}
            <p className="text-sm text-muted">For a shared deployment, set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> at build time so every phone connects automatically. The fields below override it on this device only.</p>
            <Field label="Project URL"><Input placeholder="https://xxxx.supabase.co" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
            <Field label="Anon / publishable key"><Input value={key} onChange={(e) => setKey(e.target.value)} /></Field>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => { setCloudConfig(url && key ? { url: url.trim(), key: key.trim() } : null); toast('Saved — reloading'); setTimeout(() => location.reload(), 600) }}>Save & Reload</Button>
              {store.status.mode === 'cloud' && <Button variant="outline" icon={<RefreshCw size={14} />} onClick={() => void store.sync().then((ok) => toast(ok ? 'Synced' : 'Sync failed', ok ? 'ok' : 'err'))}>Sync now</Button>}
            </div>
          </Card>
        )}
        {tab !== 'cloud' && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setS({ ...DEFAULT_SETTINGS, org_name: s.org_name })}>Reset to Default</Button>
            <Button className="flex-1" onClick={save}>Save Settings</Button>
          </div>
        )}
        <p className="text-center text-xs text-muted">Weekly cutoff currently: {DOW_LONG[settings().cutoff_day]} {fmtTime(settings().cutoff_time)}</p>
      </div>
    </Page>
  )
}
