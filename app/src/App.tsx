import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Toaster, useStore } from './ui/kit'
import Layout from './ui/Layout'
import { currentUser } from './lib/actions'
import Login from './pages/Login'
import Notifications from './pages/Notifications'
import EmpHome from './pages/emp/Home'
import AddWork from './pages/emp/AddWork'
import WeekView from './pages/emp/WeekView'
import CalendarView from './pages/emp/Calendar'
import DayDetail from './pages/emp/DayDetail'
import ApplyLeave from './pages/emp/ApplyLeave'
import LeaveHistory from './pages/emp/LeaveHistory'
import EmpAnalytics from './pages/emp/Analytics'
import Achievements from './pages/emp/Achievements'
import { TicketList, NewTicket, TicketDetail, FaqView } from './pages/emp/Helpdesk'
import DataExport from './pages/emp/DataExport'
import Profile from './pages/emp/Profile'
import More from './pages/emp/More'
import Correction from './pages/emp/Correction'
import { MyProjects, MyProjectDetail } from './pages/emp/Projects'
import AdminHome from './pages/admin/Home'
import { EmployeesList, EmployeeDetail } from './pages/admin/Employees'
import { ProjectsList, ProjectForm } from './pages/admin/Projects'
import Templates from './pages/admin/Templates'
import Assignments from './pages/admin/Assignments'
import Hours from './pages/admin/Hours'
import LeaveAdmin from './pages/admin/Leave'
import Corrections from './pages/admin/Corrections'
import ProjectAnalytics from './pages/admin/ProjectAnalytics'
import OrgAnalytics from './pages/admin/OrgAnalytics'
import GiveAchievements from './pages/admin/Achievements'
import { GanttPortfolio, GanttProject } from './pages/admin/Gantt'
import { TicketQueue, AdminTicket } from './pages/admin/Helpdesk'
import FaqAdmin from './pages/admin/Faq'
import SettingsPage from './pages/admin/Settings'
import Archive from './pages/admin/Archive'
import AdminMore from './pages/admin/More'
import EmployeeCalendar from './pages/admin/EmployeeCalendar'

function Guard({ role, children }: { role: 'employee' | 'admin'; children: ReactNode }) {
  useStore()
  const u = currentUser()
  const loc = useLocation()
  if (!u || u.status !== 'active') return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (u.role !== role) return <Navigate to={u.role === 'admin' ? '/admin' : '/'} replace />
  return <>{children}</>
}

function Splash() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-navy text-white">
      <img src="./icon.svg" className="h-16 w-16 animate-pulse" alt="" />
      <div className="text-sm text-white/70">Loading Work Tracker…</div>
    </div>
  )
}

export default function App() {
  const store = useStore()
  if (!store.status.ready) return <Splash />
  return (
    <HashRouter>
      <Toaster />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Guard role="employee"><Layout /></Guard>}>
          <Route index element={<EmpHome />} />
          <Route path="add" element={<AddWork />} />
          <Route path="week" element={<WeekView />} />
          <Route path="projects" element={<MyProjects />} />
          <Route path="projects/:id" element={<MyProjectDetail />} />
          <Route path="calendar" element={<CalendarView />} />
          <Route path="day/:date" element={<DayDetail />} />
          <Route path="correction" element={<Correction />} />
          <Route path="leave/apply" element={<ApplyLeave />} />
          <Route path="leave/history" element={<LeaveHistory />} />
          <Route path="analytics" element={<EmpAnalytics />} />
          <Route path="achievements" element={<Achievements />} />
          <Route path="helpdesk" element={<TicketList />} />
          <Route path="helpdesk/new" element={<NewTicket />} />
          <Route path="helpdesk/:id" element={<TicketDetail />} />
          <Route path="faq" element={<FaqView />} />
          <Route path="export" element={<DataExport />} />
          <Route path="profile" element={<Profile />} />
          <Route path="more" element={<More />} />
        </Route>
        <Route path="/notifications" element={<NotifShell />}>
          <Route index element={<Notifications />} />
        </Route>
        <Route path="/admin" element={<Guard role="admin"><Layout admin /></Guard>}>
          <Route index element={<AdminHome />} />
          <Route path="employees" element={<EmployeesList />} />
          <Route path="employees/:id" element={<EmployeeDetail />} />
          <Route path="calendar/:id" element={<EmployeeCalendar />} />
          <Route path="projects" element={<ProjectsList />} />
          <Route path="projects/:id" element={<ProjectForm />} />
          <Route path="templates" element={<Templates />} />
          <Route path="assignments" element={<Assignments />} />
          <Route path="hours" element={<Hours />} />
          <Route path="leave" element={<LeaveAdmin />} />
          <Route path="corrections" element={<Corrections />} />
          <Route path="analytics" element={<OrgAnalytics />} />
          <Route path="analytics/projects" element={<ProjectAnalytics />} />
          <Route path="achievements" element={<GiveAchievements />} />
          <Route path="gantt" element={<GanttPortfolio />} />
          <Route path="gantt/:id" element={<GanttProject />} />
          <Route path="helpdesk" element={<TicketQueue />} />
          <Route path="helpdesk/:id" element={<AdminTicket />} />
          <Route path="faq" element={<FaqAdmin />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="archive" element={<Archive />} />
          <Route path="more" element={<AdminMore />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}

function NotifShell() {
  useStore()
  const u = currentUser()
  if (!u) return <Navigate to="/login" replace />
  return <Guard role={u.role}><Layout admin={u.role === 'admin'} /></Guard>
}
