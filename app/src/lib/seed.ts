// Demo data, created only when the database is empty. IDs are deterministic so two devices
// seeding at the same time converge on the same rows.
import { store } from './db'
import { addDays, isWeekend, today, weekStart } from './dates'
import { DEFAULT_SETTINGS } from './logic'
import type {
  Applause, Assignment, Employee, Faq, LeaveRequest, Project, StageTemplate, Ticket, TicketMessage, WorkEntry,
} from './types'

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export function seed() {
  const t = today()
  const now = new Date().toISOString()
  const ws = weekStart(t)
  const join = addDays(ws, -7 * 10)

  store.upsert('settings', { ...DEFAULT_SETTINGS, updated_at: now })

  const templates: StageTemplate[] = [
    { id: 'tpl-default', name: 'Default Template', is_default: true, created_at: now, stages: ['Planning', 'Research', 'Design', 'Development', 'Testing', 'Review', 'Revision', 'Finalization', 'Deployment', 'Maintenance', 'Other'].map((n, i) => ({ name: n, days: [5, 5, 7, 20, 7, 3, 3, 3, 2, null, null][i] })) },
    { id: 'tpl-seo', name: 'SEO Template', is_default: false, created_at: now, stages: [{ name: 'Audit', days: 7 }, { name: 'Keyword Research', days: 7 }, { name: 'On-page', days: 14 }, { name: 'Off-page', days: 21 }, { name: 'Reporting', days: 5 }] },
    { id: 'tpl-app', name: 'App Development', is_default: false, created_at: now, stages: [{ name: 'Planning', days: 7 }, { name: 'UI/UX', days: 10 }, { name: 'Development', days: 30 }, { name: 'Testing', days: 10 }, { name: 'Deployment', days: 5 }] },
    { id: 'tpl-design', name: 'Design Project', is_default: false, created_at: now, stages: [{ name: 'Brief', days: 3 }, { name: 'Moodboard', days: 5 }, { name: 'Concepts', days: 10 }, { name: 'Revision', days: 7 }, { name: 'Handoff', days: 3 }] },
    { id: 'tpl-mkt', name: 'Marketing Campaign', is_default: false, created_at: now, stages: [{ name: 'Strategy', days: 5 }, { name: 'Content', days: 14 }, { name: 'Launch', days: 3 }, { name: 'Optimization', days: 14 }, { name: 'Reporting', days: 4 }] },
  ]
  store.upsertMany('templates', templates)

  const emp = (n: number, name: string, email: string, loc: string, editable: boolean, role: Employee['role'] = 'employee', status: Employee['status'] = 'active'): Employee => ({
    id: `seed-emp-${n}`, code: `EMP${String(n).padStart(3, '0')}`, name, email, role, status, default_location: loc,
    location_editable: editable, join_date: join, offboarded_at: status === 'offboarded' ? now : null, created_at: now,
  })
  const employees: Employee[] = [
    emp(0, 'Priya Admin', 'admin@digifluence.com', 'Office', true, 'admin'),
    emp(1, 'John Davis', 'john.davis@digifluence.com', 'Office', true),
    emp(2, 'Sarah Miller', 'sarah.miller@digifluence.com', 'Work From Home', false),
    emp(3, 'Rahul Kapoor', 'rahul.kapoor@digifluence.com', 'Office', false),
    emp(4, 'Priya Sharma', 'priya.sharma@digifluence.com', 'Office', true),
    emp(5, 'Amit Verma', 'amit.verma@digifluence.com', 'College', false),
    emp(6, 'Neha Gupta', 'neha.gupta@digifluence.com', 'Office', false),
    emp(7, 'Kiran Rao', 'kiran.rao@digifluence.com', 'Office', false, 'employee', 'offboarded'),
    emp(8, 'Meera Iyer', 'meera.iyer@digifluence.com', 'Office', false), // newly onboarded: no allocations yet
  ]
  employees[8].join_date = addDays(t, -2)
  store.upsertMany('employees', employees)

  const proj = (id: string, code: string, name: string, type: string, tpl: string, alloc: number, start: number, end: number, desc: string): Project => ({
    id, code, name, description: desc, project_type: type, template_id: tpl, allocated_hours: alloc,
    start_date: addDays(ws, start), end_date: addDays(ws, end), status: 'active', stage_days: {}, archived_at: null, report: null, created_at: now,
  })
  const projects: Project[] = [
    proj('seed-p-24', 'DF-024', 'E-commerce Website', 'Development', 'tpl-default', 400, -70, 40, 'Build a modern e-commerce platform.'),
    proj('seed-p-31', 'DF-031', 'SEO Campaign', 'SEO', 'tpl-seo', 160, -60, 10, 'Organic growth campaign for the client.'),
    proj('seed-p-45', 'DF-045', 'Mobile Application', 'App Development', 'tpl-app', 220, -65, 25, 'Cross-platform mobile app.'),
    proj('seed-p-47', 'DF-047', 'Brand Redesign', 'Design', 'tpl-design', 120, -30, 20, 'Refresh of brand identity.'),
    proj('seed-p-49', 'DF-049', 'Marketing Automation', 'Marketing', 'tpl-mkt', 100, -20, 45, 'Email and CRM automation.'),
    proj('seed-p-52', 'DF-052', 'Analytics Dashboard', 'Development', 'tpl-default', 80, 7, 60, 'Internal analytics dashboard.'),
  ]
  store.upsertMany('projects', projects)

  const assign: [string, number[]][] = [
    ['seed-p-24', [1, 2, 3, 4]], ['seed-p-31', [1, 2, 5]], ['seed-p-45', [1, 3, 4, 6, 7]], ['seed-p-47', [2, 6]], ['seed-p-49', [4, 5, 6]], ['seed-p-52', [3]],
  ]
  const assignments: Assignment[] = []
  for (const [p, es] of assign) for (const n of es) if (n !== 7) assignments.push({ id: `seed-a-${p}-${n}`, project_id: p, employee_id: `seed-emp-${n}`, created_at: now })
  store.upsertMany('assignments', assignments)

  // Work entries for the last ~9 weeks up to yesterday (and today for some)
  const r = rng(42)
  const chips = ['UI changes', 'Client revision', 'Bug fixing', 'Research', 'Meeting', 'Testing', 'Deployment']
  const deliver = ['Created homepage UI', 'Fixed 7 bugs', 'Completed keyword research', 'Published 4 articles', 'Deployed version 2.1', 'Wrote test cases', '']
  const stageMap: Record<string, string[]> = {
    'seed-p-24': ['Design', 'Development', 'Testing', 'Review'],
    'seed-p-31': ['Audit', 'Keyword Research', 'On-page', 'Off-page'],
    'seed-p-45': ['UI/UX', 'Development', 'Testing'],
    'seed-p-47': ['Moodboard', 'Concepts', 'Revision'],
    'seed-p-49': ['Strategy', 'Content', 'Launch'],
    'seed-p-52': ['Planning'],
  }
  const entries: WorkEntry[] = []
  let n = 0
  for (const e of employees) {
    if (e.role !== 'employee' || e.id === 'seed-emp-8') continue
    const mine = assignments.filter((a) => a.employee_id === e.id).map((a) => a.project_id).filter((p) => p !== 'seed-p-52' || true)
    if (e.id === 'seed-emp-7') mine.push('seed-p-45')
    for (let d = addDays(ws, -7 * 9); d <= t; d = addDays(d, 1)) {
      if (isWeekend(d)) continue
      if (e.id === 'seed-emp-7' && d > addDays(ws, -21)) continue
      if (d === t && r() < 0.4 && e.id !== 'seed-emp-1') continue
      if (r() < 0.07 && d < addDays(t, -1)) continue // a few missing days
      const k = 1 + Math.floor(r() * Math.min(3, mine.length))
      const picks = [...mine].sort(() => r() - 0.5).slice(0, k)
      let left = 6 + Math.floor(r() * 9) / 4 // 6 – 8h per day
      for (const p of picks) {
        const proj = projects.find((x) => x.id === p)!
        if (proj.start_date! > d) continue
        const hrs = picks.length === 1 ? left : Math.max(0.5, Math.round((left / picks.length + (r() - 0.5)) * 4) / 4)
        left -= hrs
        const stages = stageMap[p]
        const st = stages[Math.min(stages.length - 1, Math.floor(((d > addDays(ws, -35) ? 0.5 : 0) + r() * 0.6) * stages.length))]
        entries.push({
          id: `seed-e-${n++}`, employee_id: e.id, date: d, project_id: p, category: null, stage: st,
          hours: Math.min(8, Math.max(0.25, hrs)), description: r() < 0.6 ? chips[Math.floor(r() * chips.length)] : '',
          location: e.default_location === 'Office' && r() < 0.2 ? 'Work From Home' : e.default_location,
          deliverable: r() < 0.25 ? deliver[Math.floor(r() * deliver.length)] : '', stage_completed: r() < 0.04,
          created_at: now, updated_at: now, updated_by: e.id, updated_by_name: e.name, updated_by_role: 'employee',
        })
        if (left <= 0) break
      }
      if (r() < 0.2) {
        entries.push({
          id: `seed-e-${n++}`, employee_id: e.id, date: d, project_id: null, category: r() < 0.7 ? 'Meeting' : 'Training', stage: null,
          hours: 0.5 + Math.floor(r() * 3) * 0.25, description: 'Team sync', location: e.default_location, deliverable: '', stage_completed: false,
          created_at: now, updated_at: now, updated_by: e.id, updated_by_name: e.name, updated_by_role: 'employee',
        })
      }
    }
  }
  // Push DF-045 over 85%, DF-031 into overrun for health demos
  store.upsertMany('entries', entries)
  const used = (p: string) => entries.filter((x) => x.project_id === p).reduce((a, x) => a + x.hours, 0)
  store.upsert('projects', { ...projects[2], allocated_hours: Math.max(50, Math.round(used('seed-p-45') / 0.9)) })
  store.upsert('projects', { ...projects[1], allocated_hours: Math.max(40, Math.round(used('seed-p-31') / 1.15)) })
  store.upsert('projects', { ...projects[0], allocated_hours: Math.max(60, Math.round(used('seed-p-24') / 0.7)) })
  store.upsert('projects', { ...projects[3], allocated_hours: Math.max(40, Math.round(used('seed-p-47') / 1.04)) })
  store.upsert('projects', { ...projects[4], allocated_hours: Math.max(40, Math.round(used('seed-p-49') / 0.55)) })

  const leave = (id: string, e: number, type: LeaveRequest['type'], s: string, en: string, reason: LeaveRequest['reason'], notes: string, status: LeaveRequest['status'], comment = ''): LeaveRequest => ({
    id, employee_id: `seed-emp-${e}`, type, start_date: s, end_date: en, session: type === 'Half Day' ? 'AM' : null, reason, notes, status,
    admin_comment: comment, decided_by: status === 'Pending' ? null : 'seed-emp-0', decided_at: status === 'Pending' ? null : now, created_at: now,
  })
  store.upsertMany('leaves', [
    leave('seed-l-1', 1, 'Full Day', addDays(ws, -24), addDays(ws, -24), 'Sick', 'Fever', 'Approved'),
    leave('seed-l-2', 1, 'Multiple Days', addDays(ws, -45), addDays(ws, -43), 'Personal', 'Family trip', 'Rejected', 'Please provide more details about the trip.'),
    leave('seed-l-3', 1, 'Multiple Days', addDays(ws, 9), addDays(ws, 11), 'Holiday', 'Family trip', 'Pending'),
    leave('seed-l-4', 2, 'Multiple Days', addDays(ws, 14), addDays(ws, 18), 'Personal', 'Family trip', 'Pending'),
    leave('seed-l-5', 3, 'Full Day', addDays(ws, 8), addDays(ws, 8), 'Sick', 'Doctor appointment', 'Pending'),
    leave('seed-l-6', 4, 'Half Day', addDays(ws, 10), addDays(ws, 10), 'Personal', 'Personal work', 'Pending'),
    leave('seed-l-7', 6, 'Full Day', addDays(ws, -10), addDays(ws, -10), 'Personal', '', 'Approved'),
  ])

  const tk = (n: number, e: number, cat: string, subj: string, desc: string, status: Ticket['status'], daysAgo: number, prio: Ticket['priority'] = 'Medium'): Ticket => {
    const c = new Date(Date.now() - daysAgo * 86400000).toISOString()
    return {
      id: `seed-t-${n}`, code: `HD-${1040 + n}`, employee_id: `seed-emp-${e}`, category: cat, subject: subj, description: desc, screenshot: null,
      status, priority: prio, assigned_to: status === 'Open' ? null : 'seed-emp-0', created_at: c, updated_at: c,
      resolved_at: status === 'Resolved' || status === 'Closed' ? now : null, closed_at: status === 'Closed' ? now : null,
    }
  }
  store.upsertMany('tickets', [
    tk(2, 1, 'Other', 'Leave approval', 'How long does leave approval usually take?', 'Closed', 20),
    tk(3, 1, 'Bug', 'Export not working', 'I am unable to export my work data for last week.', 'Resolved', 6),
    tk(4, 3, 'Data correction', 'Data mismatch', 'My hours for Tuesday look doubled.', 'In Progress', 3, 'High'),
    tk(5, 2, 'Access issue', 'Login issue', 'Could not open the app on my new phone.', 'Open', 1),
    tk(6, 6, 'How-do-I', 'Copy last week', 'How do I copy last week into this week?', 'Open', 8, 'Low'),
  ])
  const msg = (n: number, tId: number, a: number, role: TicketMessage['author_role'], body: string, internal = false): TicketMessage => ({
    id: `seed-m-${n}`, ticket_id: `seed-t-${tId}`, author_id: `seed-emp-${a}`, author_name: a === 0 ? 'Priya Admin' : employees[a].name, author_role: role, body, internal, created_at: now,
  })
  store.upsertMany('ticket_messages', [
    msg(1, 3, 0, 'admin', 'Issue has been fixed. Please try again.'),
    msg(2, 4, 0, 'admin', 'Looks like a duplicate sync. Checking audit trail.', true),
    msg(3, 4, 0, 'admin', 'We are looking into this and will update you shortly.'),
    msg(4, 2, 0, 'admin', 'Usually within one working day.'),
  ])

  const faq = (n: number, c: string, q: string, a: string): Faq => ({ id: `seed-f-${n}`, category: c, question: q, answer: a, created_at: now, updated_at: now })
  store.upsertMany('faqs', [
    faq(1, 'How-do-I', 'How do I log work?', 'Tap “+ Add Work”, select your project, stage and time, then tap Save Entry. It takes under a minute.'),
    faq(2, 'How-do-I', 'How do I apply for leave?', 'Open More → Apply for Leave, choose the leave type, dates and reason, then Submit Request.'),
    faq(3, 'How-do-I', 'Can I work on multiple projects in one day?', 'Yes. Use “Add Another Project” in Add Work Entry, or fill the Week View grid.'),
    faq(4, 'Data correction', 'My week is locked — how do I fix a mistake?', 'Open the day in Calendar and tap Request Correction. Admin will review and apply it.'),
    faq(5, 'Bug', 'Why is my data not updating?', 'Entries made offline show “Pending Sync” and upload automatically when you are back online.'),
  ])

  const ap = (n: number, e: number, m: string, badge: string | null, daysAgo: number): Applause => ({
    id: `seed-ap-${n}`, employee_id: `seed-emp-${e}`, from_id: 'seed-emp-0', from_name: 'Priya Admin', message: m, badge,
    created_at: new Date(Date.now() - daysAgo * 86400000).toISOString(),
  })
  store.upsertMany('applause', [
    ap(1, 1, 'Great work on the E-commerce project!', 'Milestone Achiever', 2),
    ap(2, 1, 'Your dedication is inspiring!', null, 20),
    ap(3, 1, 'Awesome contribution to the campaign.', 'Problem Solver', 40),
    ap(4, 2, 'Going the extra mile on SEO!', 'Client Champion', 5),
    ap(5, 4, 'Great teamwork on the mobile app launch.', 'Team Player', 9),
  ])
}
