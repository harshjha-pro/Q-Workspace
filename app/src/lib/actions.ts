// All mutations go through here so every change is audited and notifications are raised consistently.
import { store } from './db'
import { fmtDate, fmtRange, today, weekStart } from './dates'
import {
  empName, healthOf, hoursByKey, isDateLocked, nextCode, nowIso, projectLabel, projectUsed, settings, sumH, uid,
} from './logic'
import type {
  Applause, AuditLog, CorrectionProposal, CorrectionRequest, Employee, Faq, LeaveRequest, OrgSettings, Project,
  ProjectReport, StageTemplate, Ticket, TicketStatus, WorkEntry,
} from './types'

// ---------- session ----------
const SESSION_KEY = 'wt-user'
export function currentUserId() {
  return localStorage.getItem(SESSION_KEY)
}
export function currentUser(): Employee | undefined {
  return store.get('employees', currentUserId())
}
export function login(id: string) {
  const e = store.get('employees', id)
  if (!e) throw new Error('Unknown user')
  if (e.status !== 'active') throw new Error('This account has been offboarded. Access is revoked.')
  localStorage.setItem(SESSION_KEY, id)
}
export function logout() {
  localStorage.removeItem(SESSION_KEY)
}
function actor() {
  const u = currentUser()
  return { id: u?.id ?? null, name: u?.name ?? 'System', role: u?.role ?? ('system' as const) }
}

export function audit(entity: string, entity_id: string, action: string, details: Record<string, unknown> = {}) {
  const a = actor()
  const row: AuditLog = {
    id: uid(), entity, entity_id, action, actor_id: a.id, actor_name: a.name, actor_role: a.role, details, at: nowIso(),
  }
  store.upsert('audit', row)
}

export function notify(user_id: string, kind: string, title: string, body: string, link: string) {
  store.upsert('notifications', { id: uid(), user_id, kind, title, body, link, read: false, created_at: nowIso() })
}
function notifyAdmins(kind: string, title: string, body: string, link: string) {
  for (const e of store.all('employees')) if (e.role === 'admin' && e.status === 'active') notify(e.id, kind, title, body, link)
}
export function markAllRead(userId: string) {
  const rows = store.all('notifications').filter((n) => n.user_id === userId && !n.read)
  if (rows.length) store.upsertMany('notifications', rows.map((n) => ({ ...n, read: true })))
}

// ---------- work entries ----------
export type EntryInput = Omit<WorkEntry, 'id' | 'employee_id' | 'created_at' | 'updated_at' | 'updated_by' | 'updated_by_name' | 'updated_by_role'>

export function validateEntry(e: EntryInput): string | null {
  if (!e.project_id && !e.category) return 'Select a project or an internal category.'
  if (e.project_id && !e.stage) return 'Select a stage.'
  const h = Number(e.hours)
  if (!(h > 0)) return 'Enter the time spent.'
  if (h > 8) return 'A single entry can be at most 8 hours.'
  if (Math.round(h * 4) !== h * 4) return 'Minutes must be 0, 15, 30 or 45.'
  if (e.description.length > 150) return 'Description is limited to 150 characters.'
  return null
}

/** Employee-side save. Refuses locked days (employee must use Request Correction). */
export function saveOwnEntry(input: EntryInput, existingId?: string): WorkEntry {
  const u = currentUser()!
  const err = validateEntry(input)
  if (err) throw new Error(err)
  if (input.date < u.join_date) throw new Error('Cannot log work before your join date.')
  if (isDateLocked(input.date)) throw new Error('This week is locked. Use Request Correction instead.')
  const prev = existingId ? store.get('entries', existingId) : undefined
  if (prev && (prev.employee_id !== u.id || isDateLocked(prev.date))) throw new Error('This entry can no longer be edited.')
  if (input.project_id) {
    const assigned = store.all('assignments').some((a) => a.project_id === input.project_id && a.employee_id === u.id)
    const p = store.get('projects', input.project_id)
    if ((!assigned || p?.status !== 'active') && prev?.project_id !== input.project_id) throw new Error('You are not assigned to this project.')
  }
  const now = nowIso()
  const row: WorkEntry = {
    ...input,
    id: prev?.id ?? uid(),
    employee_id: u.id,
    hours: Number(input.hours),
    stage: input.project_id ? input.stage : null,
    category: input.project_id ? null : input.category,
    created_at: prev?.created_at ?? now,
    updated_at: now,
    updated_by: u.id,
    updated_by_name: u.name,
    updated_by_role: 'employee',
  }
  store.upsert('entries', row)
  audit('entry', row.id, prev ? 'updated' : 'created', { date: row.date, hours: row.hours, project: projectLabel(row) })
  return row
}
export function deleteOwnEntry(id: string) {
  const u = currentUser()!
  const e = store.get('entries', id)
  if (!e || e.employee_id !== u.id) return
  if (isDateLocked(e.date)) throw new Error('This week is locked.')
  store.remove('entries', id)
  audit('entry', id, 'deleted', { date: e.date, hours: e.hours, project: projectLabel(e) })
}

/** Admin edit — never restricted by the lock (Section 17); always attributed. */
export function adminSaveEntry(row: WorkEntry, note = 'Modified by Admin') {
  const u = currentUser()!
  const err = validateEntry(row)
  if (err) throw new Error(err)
  const prev = store.get('entries', row.id)
  const next: WorkEntry = {
    ...row,
    hours: Number(row.hours),
    stage: row.project_id ? row.stage : null,
    category: row.project_id ? null : row.category,
    created_at: prev?.created_at ?? nowIso(),
    updated_at: nowIso(),
    updated_by: u.id,
    updated_by_name: u.name,
    updated_by_role: 'admin',
  }
  store.upsert('entries', next)
  const changes: Record<string, unknown> = {}
  if (prev) {
    for (const k of ['employee_id', 'date', 'project_id', 'category', 'stage', 'hours', 'description', 'location', 'deliverable'] as const) {
      if (prev[k] !== next[k]) changes[k] = { from: prev[k], to: next[k] }
    }
  }
  audit('entry', next.id, prev ? (prev.employee_id !== next.employee_id || prev.project_id !== next.project_id ? 'reassigned' : 'updated') : 'created', {
    note: `${note} — ${u.name}`, locked: isDateLocked(next.date), changes,
  })
  return next
}
export function adminDeleteEntry(id: string) {
  const e = store.get('entries', id)
  if (!e) return
  store.remove('entries', id)
  audit('entry', id, 'deleted', { note: `Deleted by Admin — ${actor().name}`, date: e.date, hours: e.hours, employee: empName(e.employee_id) })
}

// ---------- leave ----------
export function applyLeave(input: Pick<LeaveRequest, 'type' | 'start_date' | 'end_date' | 'session' | 'reason' | 'notes'>) {
  const u = currentUser()!
  const s = settings()
  const end = input.type === 'Multiple Days' ? input.end_date : input.start_date
  if (!input.start_date) throw new Error('Select a start date.')
  if (end < input.start_date) throw new Error('End date must be on or after the start date.')
  const earliest = new Date()
  earliest.setDate(earliest.getDate() - s.retro_leave_days)
  const earliestStr = earliest.toISOString().slice(0, 10)
  if (input.start_date < earliestStr) throw new Error(`Leave can be requested at most ${s.retro_leave_days} days in the past.`)
  if (input.start_date < today() && !input.notes.trim()) throw new Error('Retroactive leave needs an explanatory note.')
  if (input.reason === 'Other' && !input.notes.trim()) throw new Error('Notes are required when the reason is Other.')
  if (input.notes.length > 250) throw new Error('Notes are limited to 250 characters.')
  const clash = store.all('leaves').find((l) => l.employee_id === u.id && l.status !== 'Rejected' && l.start_date <= end && l.end_date >= input.start_date)
  if (clash) throw new Error(`These dates overlap an existing ${clash.status.toLowerCase()} leave request (${fmtRange(clash.start_date, clash.end_date)}).`)
  const row: LeaveRequest = {
    id: uid(), employee_id: u.id, type: input.type, start_date: input.start_date, end_date: end,
    session: input.type === 'Half Day' ? input.session ?? 'AM' : null, reason: input.reason, notes: input.notes.trim(),
    status: 'Pending', admin_comment: '', decided_by: null, decided_at: null, created_at: nowIso(),
  }
  store.upsert('leaves', row)
  audit('leave', row.id, 'submitted', { type: row.type, dates: fmtRange(row.start_date, row.end_date) })
  notifyAdmins('leave', 'New leave request', `${u.name} requested ${row.type.toLowerCase()} leave (${fmtRange(row.start_date, end)}).`, '/admin/leave')
  return row
}
export function cancelLeave(id: string) {
  const l = store.get('leaves', id)
  if (!l || l.status !== 'Pending') throw new Error('Only pending requests can be cancelled.')
  store.remove('leaves', id)
  audit('leave', id, 'cancelled by employee', {})
}
export function decideLeave(id: string, approve: boolean, comment: string) {
  const l = store.get('leaves', id)
  if (!l || l.status !== 'Pending') return
  const u = currentUser()!
  store.upsert('leaves', { ...l, status: approve ? 'Approved' : 'Rejected', admin_comment: comment.trim(), decided_by: u.id, decided_at: nowIso() })
  audit('leave', id, approve ? 'approved' : 'rejected', { comment })
  notify(l.employee_id, 'leave', `Leave ${approve ? 'approved' : 'rejected'}`, `Your leave for ${fmtRange(l.start_date, l.end_date)} was ${approve ? 'approved' : 'rejected'}${comment ? ': ' + comment : '.'}`, '/leave/history')
}

// ---------- corrections ----------
export function requestCorrection(input: { kind: CorrectionRequest['kind']; entry_id: string | null; date: string; proposed: CorrectionProposal | null; reason: string }) {
  const u = currentUser()!
  if (!input.reason.trim()) throw new Error('Please describe why this correction is needed.')
  const entry = input.entry_id ? store.get('entries', input.entry_id) : undefined
  const original: CorrectionProposal | null = entry
    ? { project_id: entry.project_id, category: entry.category, stage: entry.stage, hours: entry.hours, description: entry.description, deliverable: entry.deliverable, location: entry.location }
    : null
  if (input.proposed) {
    const err = validateEntry({ ...input.proposed, date: input.date, stage_completed: false })
    if (err) throw new Error(err)
  }
  const row: CorrectionRequest = {
    id: uid(), employee_id: u.id, entry_id: input.entry_id, kind: input.kind, date: input.date, original, proposed: input.proposed,
    reason: input.reason.trim(), status: 'Pending', admin_comment: '', decided_by: null, decided_at: null, created_at: nowIso(),
  }
  store.upsert('corrections', row)
  audit('correction', row.id, 'requested', { kind: row.kind, date: row.date })
  notifyAdmins('correction', 'New correction request', `${u.name} requested a correction for ${fmtDate(row.date, true)}.`, '/admin/corrections')
  return row
}
export function decideCorrection(id: string, approve: boolean, comment: string, override?: CorrectionProposal | null) {
  const c = store.get('corrections', id)
  if (!c || c.status !== 'Pending') return
  const u = currentUser()!
  if (approve) {
    const p = override ?? c.proposed
    if (c.kind === 'delete' && c.entry_id) {
      adminDeleteEntry(c.entry_id)
    } else if (p) {
      const existing = c.entry_id ? store.get('entries', c.entry_id) : undefined
      const base: WorkEntry = existing ?? {
        id: uid(), employee_id: c.employee_id, date: c.date, project_id: null, category: null, stage: null, hours: 0,
        description: '', location: '', deliverable: '', stage_completed: false, created_at: nowIso(), updated_at: nowIso(),
        updated_by: null, updated_by_name: null, updated_by_role: null,
      }
      adminSaveEntry({ ...base, ...p }, 'Correction approved by Admin')
    }
  }
  store.upsert('corrections', { ...c, status: approve ? 'Approved' : 'Rejected', admin_comment: comment.trim(), decided_by: u.id, decided_at: nowIso(), proposed: override ?? c.proposed })
  audit('correction', id, approve ? 'approved' : 'rejected', { comment })
  notify(c.employee_id, 'correction', `Correction ${approve ? 'approved' : 'rejected'}`, `Your correction for ${fmtDate(c.date, true)} was ${approve ? 'approved and applied' : 'rejected'}${comment ? ': ' + comment : '.'}`, `/day/${c.date}`)
}

// ---------- helpdesk ----------
export function createTicket(input: Pick<Ticket, 'category' | 'subject' | 'description' | 'screenshot'>) {
  const u = currentUser()!
  if (!input.subject.trim()) throw new Error('Subject is required.')
  if (input.subject.length > 100) throw new Error('Subject is limited to 100 characters.')
  if (!input.description.trim()) throw new Error('Description is required.')
  if (input.description.length > 1000) throw new Error('Description is limited to 1000 characters.')
  const now = nowIso()
  const t: Ticket = {
    id: uid(), code: nextCode('HD-', store.all('tickets').map((x) => x.code), 4, 1000), employee_id: u.id,
    category: input.category, subject: input.subject.trim(), description: input.description.trim(), screenshot: input.screenshot,
    status: 'Open', priority: 'Medium', assigned_to: null, created_at: now, updated_at: now, resolved_at: null, closed_at: null,
  }
  store.upsert('tickets', t)
  audit('ticket', t.id, 'created', { code: t.code })
  notifyAdmins('ticket', `New ticket ${t.code}`, `${u.name}: ${t.subject}`, `/admin/helpdesk/${t.id}`)
  return t
}
export function addTicketMessage(ticketId: string, body: string, internal = false) {
  const u = currentUser()!
  const t = store.get('tickets', ticketId)
  if (!t || !body.trim()) return
  if (body.length > 1000) throw new Error('Message is too long.')
  store.upsert('ticket_messages', { id: uid(), ticket_id: ticketId, author_id: u.id, author_name: u.name, author_role: u.role, body: body.trim(), internal, created_at: nowIso() })
  store.upsert('tickets', { ...t, updated_at: nowIso() })
  audit('ticket', ticketId, internal ? 'internal note' : u.role === 'admin' ? 'responded' : 'commented', {})
  if (!internal) {
    if (u.role === 'admin') notify(t.employee_id, 'ticket', `Reply on ${t.code}`, body.trim().slice(0, 120), `/helpdesk/${t.id}`)
    else if (t.assigned_to) notify(t.assigned_to, 'ticket', `${u.name} commented on ${t.code}`, body.trim().slice(0, 120), `/admin/helpdesk/${t.id}`)
    else notifyAdmins('ticket', `${u.name} commented on ${t.code}`, body.trim().slice(0, 120), `/admin/helpdesk/${t.id}`)
  }
}
export function setTicketStatus(ticketId: string, status: TicketStatus) {
  const u = currentUser()!
  const t = store.get('tickets', ticketId)
  if (!t || t.status === status) return
  if (u.role !== 'admin') {
    if (!(t.status === 'Resolved' && status === 'Open')) throw new Error('Only resolved tickets can be reopened.')
  }
  const now = nowIso()
  store.upsert('tickets', {
    ...t, status, updated_at: now,
    resolved_at: status === 'Resolved' ? now : status === 'Open' || status === 'In Progress' ? null : t.resolved_at,
    closed_at: status === 'Closed' ? now : null,
  })
  audit('ticket', ticketId, `status → ${status}`, { from: t.status })
  if (u.role === 'admin') notify(t.employee_id, 'ticket', `${t.code} is now ${status}`, t.subject, `/helpdesk/${t.id}`)
  else notifyAdmins('ticket', `${t.code} reopened`, `${u.name} reopened: ${t.subject}`, `/admin/helpdesk/${t.id}`)
}
export function updateTicket(ticketId: string, patch: Partial<Pick<Ticket, 'assigned_to' | 'priority'>>) {
  const t = store.get('tickets', ticketId)
  if (!t) return
  store.upsert('tickets', { ...t, ...patch, updated_at: nowIso() })
  audit('ticket', ticketId, patch.assigned_to !== undefined ? `assigned to ${empName(patch.assigned_to)}` : `priority → ${patch.priority}`, {})
}
export function saveFaq(f: Omit<Faq, 'created_at' | 'updated_at'> & { created_at?: string }) {
  if (!f.question.trim() || !f.answer.trim()) throw new Error('Question and answer are required.')
  const now = nowIso()
  store.upsert('faqs', { ...f, question: f.question.trim(), answer: f.answer.trim(), created_at: f.created_at ?? now, updated_at: now })
  audit('faq', f.id, 'saved', { question: f.question })
}
export function deleteFaq(id: string) {
  store.remove('faqs', id)
  audit('faq', id, 'deleted', {})
}

// ---------- recognition ----------
export function sendApplause(employee_id: string, message: string, badge: string | null) {
  const u = currentUser()!
  if (!message.trim()) throw new Error('A short applause message is required.')
  if (message.length > 150) throw new Error('Message is limited to 150 characters.')
  const emp = store.get('employees', employee_id)
  if (!emp || emp.status !== 'active') throw new Error('Select an active employee.')
  const row: Applause = { id: uid(), employee_id, from_id: u.id, from_name: u.name, message: message.trim(), badge, created_at: nowIso() }
  store.upsert('applause', row)
  audit('applause', row.id, badge ? `badge awarded: ${badge}` : 'applause sent', { to: emp.name })
  notify(employee_id, 'applause', badge ? `You received the “${badge}” badge` : 'You received applause 👏', message.trim(), '/achievements')
}

// ---------- employees ----------
export function saveEmployee(e: Partial<Employee> & { name: string; email: string }) {
  if (!e.name.trim()) throw new Error('Name is required.')
  const prev = e.id ? store.get('employees', e.id) : undefined
  const row: Employee = {
    id: prev?.id ?? uid(),
    code: prev?.code ?? nextCode('EMP', store.all('employees').map((x) => x.code), 3, 0),
    name: e.name.trim(),
    email: e.email.trim(),
    role: e.role ?? prev?.role ?? 'employee',
    status: prev?.status ?? 'active',
    default_location: e.default_location ?? prev?.default_location ?? settings().default_location,
    location_editable: e.location_editable ?? prev?.location_editable ?? false,
    join_date: e.join_date ?? prev?.join_date ?? today(),
    offboarded_at: prev?.offboarded_at ?? null,
    created_at: prev?.created_at ?? nowIso(),
  }
  store.upsert('employees', row)
  audit('employee', row.id, prev ? 'updated' : 'created', { name: row.name })
  return row
}
export function offboardEmployee(id: string) {
  const e = store.get('employees', id)
  if (!e || e.status === 'offboarded') return
  store.upsert('employees', { ...e, status: 'offboarded', offboarded_at: nowIso() })
  for (const a of store.all('assignments').filter((a) => a.employee_id === id)) store.remove('assignments', a.id)
  audit('employee', id, 'offboarded', { name: e.name })
}
export function updateOwnLocation(loc: string) {
  const u = currentUser()!
  if (!u.location_editable) throw new Error('Your work location is set by Admin.')
  store.upsert('employees', { ...u, default_location: loc })
  audit('employee', u.id, 'default location changed', { to: loc })
}

// ---------- projects ----------
export function saveProject(p: Omit<Project, 'id' | 'code' | 'created_at' | 'status' | 'archived_at' | 'report'> & { id?: string }) {
  if (!p.name.trim()) throw new Error('Project name is required.')
  if (p.name.length > 100) throw new Error('Project name is limited to 100 characters.')
  if (!(p.allocated_hours > 0)) throw new Error('Allocated hours must be greater than 0.')
  if (p.start_date && p.end_date && p.end_date < p.start_date) throw new Error('End date must be on or after the start date.')
  if (!p.template_id) throw new Error('Select a stage template.')
  const prev = p.id ? store.get('projects', p.id) : undefined
  const row: Project = {
    ...p,
    id: prev?.id ?? uid(),
    code: prev?.code ?? nextCode('DF-', store.all('projects').map((x) => x.code), 3, 0),
    name: p.name.trim(),
    status: prev?.status ?? 'active',
    archived_at: prev?.archived_at ?? null,
    report: prev?.report ?? null,
    created_at: prev?.created_at ?? nowIso(),
  }
  store.upsert('projects', row)
  audit('project', row.id, prev ? 'updated' : 'created', { code: row.code, allocated: row.allocated_hours })
  return row
}

export function buildReport(p: Project): ProjectReport {
  const es = store.all('entries').filter((e) => e.project_id === p.id)
  const used = sumH(es)
  const months = hoursByKey(es, (e) => e.date.slice(0, 7)).sort((a, b) => a.key.localeCompare(b.key))
  const dates = es.map((e) => e.date).sort()
  const byEmp = hoursByKey(es, (e) => e.employee_id).map((x) => ({ name: empName(x.key), hours: x.hours }))
  const deliverables = es.filter((e) => e.deliverable.trim()).sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => ({ date: e.date, employee: empName(e.employee_id), text: e.deliverable }))
  const stagesDone = new Set(es.filter((e) => e.stage_completed && e.stage).map((e) => e.stage))
  return {
    generated_at: nowIso(),
    allocated: p.allocated_hours,
    used,
    remaining: Math.max(0, p.allocated_hours - used),
    overrun: Math.max(0, used - p.allocated_hours),
    health_at_archive: healthOf({ ...p, status: 'active' }, used),
    people: byEmp.length,
    by_stage: hoursByKey(es, (e) => e.stage ?? 'Other').map((x) => ({ name: x.key, hours: x.hours })),
    by_employee: byEmp,
    by_month: months.map((m) => ({ label: m.key, hours: m.hours })),
    deliverables,
    first_entry: dates[0] ?? null,
    last_entry: dates[dates.length - 1] ?? null,
    summary: es.length
      ? `${byEmp.length} team member(s) logged ${used}h of ${p.allocated_hours}h allocated across ${new Set(es.map((e) => e.stage)).size} stage(s); ${stagesDone.size} stage(s) marked complete and ${deliverables.length} deliverable(s) recorded.`
      : 'No data recorded for this project.',
  }
}
export function archiveProject(id: string) {
  const p = store.get('projects', id)
  if (!p || p.status === 'archived') return
  const report = buildReport(p)
  store.upsert('projects', { ...p, status: 'archived', archived_at: nowIso(), report })
  audit('project', id, 'archived', { code: p.code, used: report.used })
}

// ---------- templates ----------
export function saveTemplate(t: StageTemplate) {
  if (!t.name.trim()) throw new Error('Template name is required.')
  if (store.all('templates').some((x) => x.id !== t.id && x.name.trim().toLowerCase() === t.name.trim().toLowerCase())) throw new Error('Template name must be unique.')
  const names = t.stages.map((s) => s.name.trim()).filter(Boolean)
  if (!names.length) throw new Error('A template needs at least one stage.')
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) throw new Error('Stage names must be unique within the template.')
  store.upsert('templates', { ...t, name: t.name.trim(), stages: t.stages.filter((s) => s.name.trim()).map((s) => ({ name: s.name.trim(), days: s.days })) })
  audit('template', t.id, 'saved', { name: t.name })
}
export function deleteTemplate(id: string) {
  const users = store.all('projects').filter((p) => p.template_id === id && p.status === 'active')
  if (users.length) throw new Error(`In use by active project(s): ${users.map((p) => p.code).join(', ')}`)
  const t = store.get('templates', id)
  if (t?.is_default) throw new Error('The default template cannot be deleted.')
  store.remove('templates', id)
  audit('template', id, 'deleted', { name: t?.name })
}

// ---------- assignments ----------
export function setAssignments(projectId: string, employeeIds: string[]) {
  const cur = store.all('assignments').filter((a) => a.project_id === projectId)
  const want = new Set(employeeIds)
  for (const a of cur) if (!want.has(a.employee_id)) {
    store.remove('assignments', a.id)
    audit('assignment', a.id, 'unassigned', { project: store.get('projects', projectId)?.code, employee: empName(a.employee_id) })
  }
  const have = new Set(cur.map((a) => a.employee_id))
  for (const id of employeeIds) if (!have.has(id)) {
    const row = { id: uid(), project_id: projectId, employee_id: id, created_at: nowIso() }
    store.upsert('assignments', row)
    audit('assignment', row.id, 'assigned', { project: store.get('projects', projectId)?.code, employee: empName(id) })
    notify(id, 'assignment', 'New project assignment', `You can now log time on ${store.get('projects', projectId)?.code} — ${store.get('projects', projectId)?.name}.`, '/add')
  }
}

// ---------- settings ----------
export function saveSettings(s: OrgSettings) {
  if (!s.locations.length) throw new Error('At least one work location must remain.')
  store.upsert('settings', { ...s, updated_at: nowIso() })
  audit('settings', 'org', 'updated', { cutoff: `${s.cutoff_day} ${s.cutoff_time}` })
}
export function extendCutoff(ws: string, untilIso: string, reason: string) {
  const u = currentUser()!
  if (new Date(untilIso) <= new Date()) throw new Error('The new deadline must be in the future.')
  const row = { id: uid(), week_start: weekStart(ws), until: untilIso, reason, created_by: u.id, created_at: nowIso() }
  store.upsert('cutoff_extensions', row)
  audit('cutoff', row.id, 'extended', { week: row.week_start, until: untilIso, reason })
  for (const e of store.all('employees')) if (e.role === 'employee' && e.status === 'active')
    notify(e.id, 'lock', 'Weekly cutoff extended', `The week of ${fmtDate(row.week_start, true)} is open for edits until ${new Date(untilIso).toLocaleString()}.`, '/week')
}

export { projectUsed }
