export type Role = 'employee' | 'admin'
export type Location = string // 'Office' | 'Work From Home' | 'College' (admin-editable list)

export interface Employee {
  id: string
  code: string // EMP001 — system-assigned, immutable
  name: string
  email: string
  role: Role
  status: 'active' | 'offboarded'
  default_location: Location
  location_editable: boolean
  join_date: string // YYYY-MM-DD
  offboarded_at: string | null
  created_at: string
}

export interface StageDef {
  name: string
  days: number | null // planned duration in days (drives Gantt)
}

export interface StageTemplate {
  id: string
  name: string
  stages: StageDef[]
  is_default: boolean
  created_at: string
}

export interface Project {
  id: string
  code: string // DF-024
  name: string
  description: string
  project_type: string
  template_id: string
  allocated_hours: number
  start_date: string | null
  end_date: string | null
  status: 'active' | 'archived'
  stage_days: Record<string, number> // per-project override of planned stage days
  archived_at: string | null
  report: ProjectReport | null
  created_at: string
}

export interface ProjectReport {
  generated_at: string
  allocated: number
  used: number
  remaining: number
  overrun: number
  health_at_archive: string
  people: number
  by_stage: { name: string; hours: number }[]
  by_employee: { name: string; hours: number }[]
  by_month: { label: string; hours: number }[]
  deliverables: { date: string; employee: string; text: string }[]
  first_entry: string | null
  last_entry: string | null
  summary: string
}

export interface Assignment {
  id: string
  project_id: string
  employee_id: string
  created_at: string
}

export const INTERNAL_CATEGORIES = ['Meeting', 'Training', 'Administration', 'Business Development', 'Leave', 'Other'] as const

export interface WorkEntry {
  id: string
  employee_id: string
  date: string
  project_id: string | null // null => internal category
  category: string | null // internal category name when project_id is null
  stage: string | null
  hours: number // 0.25..8 in 0.25 steps
  description: string
  location: Location
  deliverable: string
  stage_completed: boolean
  created_at: string
  updated_at: string
  updated_by: string | null
  updated_by_name: string | null
  updated_by_role: Role | null
}

export type LeaveType = 'Full Day' | 'Half Day' | 'Multiple Days'
export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected'

export interface LeaveRequest {
  id: string
  employee_id: string
  type: LeaveType
  start_date: string
  end_date: string
  session: 'AM' | 'PM' | null
  reason: 'Personal' | 'Sick' | 'Holiday' | 'Other'
  notes: string
  status: LeaveStatus
  admin_comment: string
  decided_by: string | null
  decided_at: string | null
  created_at: string
}

export type CorrectionKind = 'edit' | 'add' | 'delete'
export interface CorrectionProposal {
  project_id: string | null
  category: string | null
  stage: string | null
  hours: number
  description: string
  deliverable: string
  location: string
}
export interface CorrectionRequest {
  id: string
  employee_id: string
  entry_id: string | null
  kind: CorrectionKind
  date: string
  original: CorrectionProposal | null
  proposed: CorrectionProposal | null
  reason: string
  status: 'Pending' | 'Approved' | 'Rejected'
  admin_comment: string
  decided_by: string | null
  decided_at: string | null
  created_at: string
}

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed'
export const TICKET_CATEGORIES = ['Bug', 'How-do-I', 'Data correction', 'Access issue', 'Other'] as const

export interface Ticket {
  id: string
  code: string // HD-1047
  employee_id: string
  category: string
  subject: string
  description: string
  screenshot: string | null // compressed data URL
  status: TicketStatus
  priority: 'Low' | 'Medium' | 'High'
  assigned_to: string | null
  created_at: string
  updated_at: string
  resolved_at: string | null
  closed_at: string | null
}

export interface TicketMessage {
  id: string
  ticket_id: string
  author_id: string
  author_name: string
  author_role: Role
  body: string
  internal: boolean
  created_at: string
}

export interface Faq {
  id: string
  category: string
  question: string
  answer: string
  created_at: string
  updated_at: string
}

export const BADGES = ['Milestone Achiever', 'Fast Learner', 'Innovation', 'Team Player', 'Client Champion', 'Problem Solver'] as const

export interface Applause {
  id: string
  employee_id: string
  from_id: string
  from_name: string
  message: string
  badge: string | null
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  kind: string
  title: string
  body: string
  link: string
  read: boolean
  created_at: string
}

export interface AuditLog {
  id: string
  entity: string
  entity_id: string
  action: string
  actor_id: string | null
  actor_name: string
  actor_role: Role | 'system'
  details: Record<string, unknown>
  at: string
}

export interface CutoffExtension {
  id: string
  week_start: string // Monday
  until: string // ISO datetime
  reason: string
  created_by: string
  created_at: string
}

export interface OrgSettings {
  id: string // 'org'
  org_name: string
  cutoff_day: number // 0=Mon … 6=Sun
  cutoff_time: string // HH:MM
  locations: string[]
  default_location: string
  retro_leave_days: number
  ticket_flag_days: number
  lock_reminder_hours: number
  show_weekend: boolean
  updated_at: string
}

export interface Tables {
  employees: Employee
  templates: StageTemplate
  projects: Project
  assignments: Assignment
  entries: WorkEntry
  leaves: LeaveRequest
  corrections: CorrectionRequest
  tickets: Ticket
  ticket_messages: TicketMessage
  faqs: Faq
  applause: Applause
  notifications: Notification
  audit: AuditLog
  cutoff_extensions: CutoffExtension
  settings: OrgSettings
}
export type TableName = keyof Tables
export const TABLES: TableName[] = [
  'settings', 'employees', 'templates', 'projects', 'assignments', 'entries', 'leaves', 'corrections',
  'tickets', 'ticket_messages', 'faqs', 'applause', 'notifications', 'audit', 'cutoff_extensions',
]
