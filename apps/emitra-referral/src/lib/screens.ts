/**
 * Registry of every screen in the UI plan (130 screens). Routes not yet built
 * render a placeholder from this registry; when a real page.tsx is added at the
 * same route, Next.js serves it instead (static routes beat catch-alls).
 */
export type Area = "common" | "partner" | "admin" | "public";

export interface ScreenDef {
  id: number;
  area: Area;
  section: string;
  title: string;
  route: string;
  includes: string;
}

const S = (id: number, area: Area, section: string, title: string, route: string, includes: string): ScreenDef =>
  ({ id, area, section, title, route, includes });

export const SCREENS: ScreenDef[] = [
  // A. Common
  S(1, "common", "Login & access", "Welcome & Language", "/welcome", "eMitra branding, Hindi/English selection, login button"),
  S(2, "common", "Login & access", "Mobile Number Login", "/login", "Mobile number input, country code, continue"),
  S(3, "common", "Login & access", "OTP Verification", "/login/otp", "Six-digit OTP, auto-fill, resend timer, change number"),
  S(4, "common", "Login & access", "Role-based Access", "/access", "Route user to Admin, Staff or Partner experience"),
  S(5, "common", "Login & access", "Partner Onboarding", "/onboarding", "Centre details, owner details, bank/UPI details, review"),
  S(6, "common", "Login & access", "Onboarding Status", "/onboarding/status", "Under review, missing information, fix and resubmit"),
  S(7, "common", "Login & access", "Account Suspended", "/suspended", "Reason, access information, contact admin"),
  S(8, "common", "Login & access", "App Lock", "/lock", "PIN, fingerprint or phone authentication"),
  S(9, "common", "Login & access", "Notification Permission", "/notifications-permission", "Explain push notifications and request permission"),

  // B1. Partner – home & referral creation
  S(10, "partner", "Home & new referral", "Partner Home Dashboard", "/partner", "Centre name, in progress, completed this week, commission this month, due this week"),
  S(11, "partner", "Home & new referral", "Needs Your Action", "/partner/action", "Missing documents, correction requests, pending payments, reminders"),
  S(12, "partner", "Home & new referral", "Referral Search", "/partner/search", "Customer name, mobile or vehicle number; recent searches"),
  S(13, "partner", "Home & new referral", "Service Catalogue", "/partner/services", "Searchable services, categories, service fee, govt fee, partner commission"),
  S(14, "partner", "Home & new referral", "Select Services", "/partner/new", "Select one or multiple RTO services for one customer"),
  S(15, "partner", "Home & new referral", "Customer Details", "/partner/new/customer", "Customer mobile, name, repeat customer suggestion"),
  S(16, "partner", "Home & new referral", "Service Information Form", "/partner/new/details", "Dynamic fields per service: vehicle number, chassis number…"),
  S(17, "partner", "Home & new referral", "Document Checklist", "/partner/new/documents", "Required/optional docs, missing/uploaded/re-upload, progress"),
  S(18, "partner", "Home & new referral", "Document Capture", "/partner/new/capture", "Camera, gallery, edge detection, crop, rotate, multi-page"),
  S(19, "partner", "Home & new referral", "Upload Progress", "/partner/new/uploads", "Per-file progress, retry, offline waiting, saved-on-phone"),
  S(20, "partner", "Home & new referral", "Amount Collection", "/partner/new/amount", "Collected, service fee, govt fee, commission, amount to remit"),
  S(21, "partner", "Home & new referral", "Customer Consent", "/partner/new/consent", "Hindi/English consent statement, checkbox, consent record"),
  S(22, "partner", "Home & new referral", "Review Referral", "/partner/new/review", "Customer, services, documents, fee breakdown, edit"),
  S(23, "partner", "Home & new referral", "Referral Submitted", "/partner/new/submitted", "Referral ID, copy, WhatsApp tracking link, add another"),
  S(24, "partner", "Home & new referral", "Saved Drafts", "/partner/drafts", "Incomplete referrals, auto-save, continue editing"),

  // B2. Partner – tracking
  S(25, "partner", "Referral tracking", "Referral List", "/partner/referrals", "All, Needs Action, In Progress, Completed, Rejected"),
  S(26, "partner", "Referral tracking", "Referral Details", "/partner/referrals/sample", "Customer, service, ID, locked rate, collected, status"),
  S(27, "partner", "Referral tracking", "Stage Tracker", "/partner/referrals/sample/stages", "Vertical timeline with timestamps"),
  S(28, "partner", "Referral tracking", "Expected Completion", "/partner/referrals/sample/eta", "Expected date, delay explanation, revised status"),
  S(29, "partner", "Referral tracking", "Document Request", "/partner/referrals/sample/request", "Requested docs, reason, deadline, upload"),
  S(30, "partner", "Referral tracking", "Document Correction", "/partner/referrals/sample/correction", "Rejection reason, replace, previous history"),
  S(31, "partner", "Referral tracking", "Referral Activity", "/partner/referrals/sample/activity", "Stage updates, admin actions, responses"),
  S(32, "partner", "Referral tracking", "Rejected Referral", "/partner/referrals/sample/rejected", "Reason, next steps, create new referral"),
  S(33, "partner", "Referral tracking", "Share Customer Status", "/partner/referrals/sample/share", "WhatsApp sharing, tracking link"),
  S(34, "public", "Referral tracking", "Customer Tracking Page", "/track/sample", "No-login page, masked details, timeline, centre contact"),

  // B3. Partner – money
  S(35, "partner", "Money", "Money Dashboard", "/partner/money", "Collected, commission kept, to remit this week"),
  S(36, "partner", "Money", "Weekly Statement", "/partner/money/statement", "Mon–Sun range, collected, commission, reversals, b/f, net"),
  S(37, "partner", "Money", "Statement Details", "/partner/money/statement/entries", "Each entry linked to its referral"),
  S(38, "partner", "Money", "Payment Screen", "/partner/money/pay", "UPI button, admin UPI ID, QR, bank details"),
  S(39, "partner", "Money", "Payment Confirmation", "/partner/money/pay/confirm", "UTR/reference, optional screenshot"),
  S(40, "partner", "Money", "Payment Verification Status", "/partner/money/pay/status", "Generated, Paid by Partner, Verified, Settled"),
  S(41, "partner", "Money", "Settlement History", "/partner/money/history", "Weekly statements, amounts, status, date filters"),
  S(42, "partner", "Money", "Overdue Statement", "/partner/money/overdue", "Outstanding, due date, reminder schedule, pay"),
  S(43, "partner", "Money", "Commission Details", "/partner/money/commission", "Service-wise rate, source, locked-rate info"),

  // B4. Partner – history & profile
  S(44, "partner", "History & profile", "Monthly Business History", "/partner/history/month", "Month selector, referrals, fees, commission, daily chart"),
  S(45, "partner", "History & profile", "Yearly Business History", "/partner/history/year", "12-month charts, previous-year comparison"),
  S(46, "partner", "History & profile", "Business by Service", "/partner/history/services", "Service-wise volume and fees"),
  S(47, "partner", "History & profile", "Referral Status Analytics", "/partner/history/status", "In progress, completed, rejected distribution"),
  S(48, "partner", "History & profile", "Settlement Trend", "/partner/history/settlements", "Weekly collected, commission kept, remitted"),
  S(49, "partner", "History & profile", "My Service Rates", "/partner/profile/rates", "Commission rate for every service"),
  S(50, "partner", "History & profile", "My Profile / My Centre", "/partner/profile", "Centre name, partner ID, owner, support"),
  S(51, "partner", "History & profile", "Sub-user Management", "/partner/profile/users", "Invite, edit, deactivate, view"),
  S(52, "partner", "History & profile", "Sub-user Permissions", "/partner/profile/users/permissions", "Create referral, upload docs, view earnings, analytics"),
  S(53, "partner", "History & profile", "Notifications", "/partner/notifications", "All and Needs Action, grouped by date/type"),
  S(54, "partner", "History & profile", "Notification Preferences", "/partner/profile/notifications", "Stage changes, doc requests, settlement, announcements"),
  S(55, "partner", "History & profile", "Language & Settings", "/partner/profile/settings", "Hindi/English, text size, app lock, low-data"),
  S(56, "partner", "History & profile", "Offline & Outbox", "/partner/outbox", "Drafts, pending uploads, retry, connection status"),
  S(57, "partner", "History & profile", "Help & Support", "/partner/help", "Hindi help videos, WhatsApp support, contact"),

  // C1. Admin – dashboard & referral ops
  S(58, "admin", "Dashboard & referrals", "Admin Dashboard", "/admin", "Week/month referrals, fees, commission, outstanding"),
  S(59, "admin", "Dashboard & referrals", "Needs Attention", "/admin/attention", "Overdue, delayed, approvals, pending tasks"),
  S(60, "admin", "Dashboard & referrals", "Admin Referral Queue", "/admin/queue", "Incoming referrals, search, filters, chips"),
  S(61, "admin", "Dashboard & referrals", "Saved Queue Views", "/admin/queue/views", "New, Needs Documents, Delayed, Assigned to Me"),
  S(62, "admin", "Dashboard & referrals", "Referral Board", "/admin/queue/board", "Kanban stages"),
  S(63, "admin", "Dashboard & referrals", "Referral Detail", "/admin/referrals/sample", "Customer, service, docs, locked rate, collected, history"),
  S(64, "admin", "Dashboard & referrals", "Document Review", "/admin/referrals/sample/review", "Preview, zoom, rotate, approve/re-upload"),
  S(65, "admin", "Dashboard & referrals", "Request Documents", "/admin/referrals/sample/request", "Missing doc, reason, deadline, notify"),
  S(66, "admin", "Dashboard & referrals", "Referral Stage Update", "/admin/referrals/sample/stage", "Stage, customer label, notification, notes"),
  S(67, "admin", "Dashboard & referrals", "Assign Staff", "/admin/referrals/sample/assign", "Select staff and assign"),
  S(68, "admin", "Dashboard & referrals", "Bulk Referral Actions", "/admin/queue/bulk", "Multi-select, bulk assign/update"),
  S(69, "admin", "Dashboard & referrals", "Referral Activity Log", "/admin/referrals/sample/activity", "Who changed what, when, notes"),

  // C2. Admin – partners
  S(70, "admin", "Partners", "Partner List", "/admin/partners", "Search, active/suspended/overdue"),
  S(71, "admin", "Partners", "Add New Partner", "/admin/partners/new", "Centre, owner mobile, onboarding info"),
  S(72, "admin", "Partners", "Partner Profile", "/admin/partners/sample", "Overview, referrals, statements, rates, KYC, activity"),
  S(73, "admin", "Partners", "Partner Performance", "/admin/partners/sample/performance", "Volume, completion, commission, dues"),
  S(74, "admin", "Partners", "Partner KYC", "/admin/partners/sample/kyc", "Centre docs, identity, verification"),
  S(75, "admin", "Partners", "Partner Bank / UPI", "/admin/partners/sample/bank", "Bank, UPI, payment info"),
  S(76, "admin", "Partners", "Partner Commission", "/admin/partners/sample/commission", "Partner rate and service overrides"),
  S(77, "admin", "Partners", "Suspend / Reactivate Partner", "/admin/partners/sample/suspend", "Reason, typed confirmation, history"),
  S(78, "admin", "Partners", "Partner Sub-users", "/admin/partners/sample/users", "Operators and permissions"),
  S(79, "admin", "Partners", "Partner Health", "/admin/partners/health", "Inactive, no referrals in 30 days, rising dues"),

  // C3. Admin – services & commission
  S(80, "admin", "Services & commission", "Service Catalogue Management", "/admin/services", "Add, edit, deactivate"),
  S(81, "admin", "Services & commission", "Add / Edit Service", "/admin/services/edit", "Name, category, fees, turnaround"),
  S(82, "admin", "Services & commission", "Commission Settings", "/admin/commission", "Global default (20%)"),
  S(83, "admin", "Services & commission", "Commission Matrix", "/admin/commission/matrix", "Partners × services, inherited vs custom"),
  S(84, "admin", "Services & commission", "Edit Commission Rate", "/admin/commission/edit", "Inline edit, effective rule preview, confirm"),
  S(85, "admin", "Services & commission", "Commission Rule Details", "/admin/commission/rule", "Rate source explanation"),
  S(86, "admin", "Services & commission", "Service Stage Builder", "/admin/services/stages", "Add, reorder, configure stages"),
  S(87, "admin", "Services & commission", "Stage Notification Settings", "/admin/services/stages/notifications", "Customer-visible names, toggles"),
  S(88, "admin", "Services & commission", "Document Checklist Builder", "/admin/services/documents", "Required/optional, formats, samples"),
  S(89, "admin", "Services & commission", "Custom Information Fields", "/admin/services/fields", "Vehicle no., chassis no., text, number"),
  S(90, "admin", "Services & commission", "Live Referral Form Preview", "/admin/services/preview", "Partner form preview"),

  // C4. Admin – settlements
  S(91, "admin", "Settlements", "Admin Settlement Dashboard", "/admin/settlements", "Collected, commission, outstanding, settled"),
  S(92, "admin", "Settlements", "Partner Dues Board", "/admin/settlements/dues", "Sorted by due, age buckets, status"),
  S(93, "admin", "Settlements", "Partner Statement Detail", "/admin/settlements/statement", "Weekly breakdown, linked referrals"),
  S(94, "admin", "Settlements", "Payment Verification Queue", "/admin/settlements/verify", "Submitted payments, UTR, expected, proof"),
  S(95, "admin", "Settlements", "Verify Payment", "/admin/settlements/verify/sample", "Verify or reject with reason"),
  S(96, "admin", "Settlements", "Mark as Settled", "/admin/settlements/verify/sample/settle", "Confirm partner, amount, UTR"),
  S(97, "admin", "Settlements", "Overdue Management", "/admin/settlements/overdue", "Grace, outstanding, reminders"),
  S(98, "admin", "Settlements", "Send Payment Reminder", "/admin/settlements/remind", "Individual/bulk via WhatsApp/SMS"),
  S(99, "admin", "Settlements", "Reminder Schedule", "/admin/settlements/schedule", "Day-before, due-day, after-due"),
  S(100, "admin", "Settlements", "Settlement Settings", "/admin/settlements/settings", "Weekly cycle, minimum, 3-day grace"),
  S(101, "admin", "Settlements", "Settlement Carry Forward", "/admin/settlements/carry-forward", "Previous balance, reason, adjustment"),
  S(102, "admin", "Settlements", "Commission Reversals", "/admin/settlements/reversals", "Cancellation/refund reversal, reason"),

  // C5. Admin – analytics
  S(103, "admin", "Analytics", "Admin Analytics Dashboard", "/admin/analytics", "Business KPIs"),
  S(104, "admin", "Analytics", "Fees & Commission Trends", "/admin/analytics/fees", "Monthly and yearly"),
  S(105, "admin", "Analytics", "Referral Analytics", "/admin/analytics/referrals", "By status and service"),
  S(106, "admin", "Analytics", "Top Partners", "/admin/analytics/partners", "Ranked performance and growth"),
  S(107, "admin", "Analytics", "Dues & Ageing Analytics", "/admin/analytics/dues", "By partner and age bucket"),
  S(108, "admin", "Analytics", "Stage Turnaround Analytics", "/admin/analytics/turnaround", "Time per stage, delays"),
  S(109, "admin", "Analytics", "Staff Workload Analytics", "/admin/analytics/staff", "Assigned, completed, pending"),
  S(110, "admin", "Analytics", "Analytics Filters", "/admin/analytics/filters", "Partner, service, staff, status, date"),
  S(111, "admin", "Analytics", "Reports & Exports", "/admin/reports", "CSV/PDF, date range, timestamp"),

  // C6. Admin – staff, documents, settings
  S(112, "admin", "Staff, documents & settings", "Staff Management", "/admin/staff", "Invite by mobile, role, last active"),
  S(113, "admin", "Staff, documents & settings", "Staff Profile", "/admin/staff/sample", "Info, role, status"),
  S(114, "admin", "Staff, documents & settings", "Staff Permissions", "/admin/staff/sample/permissions", "Seven permission groups"),
  S(115, "admin", "Staff, documents & settings", "Role Presets", "/admin/staff/presets", "Processor, Accounts, Manager"),
  S(116, "admin", "Staff, documents & settings", "Permission Preview", "/admin/staff/sample/preview", "What they can view/manage"),
  S(117, "admin", "Staff, documents & settings", "Document Archive", "/admin/archive", "Archived docs, search, filters"),
  S(118, "admin", "Staff, documents & settings", "Archived Document Viewer", "/admin/archive/sample", "Reason before opening, access logging"),
  S(119, "admin", "Staff, documents & settings", "Document Access History", "/admin/archive/history", "Who viewed/uploaded/downloaded"),
  S(120, "admin", "Staff, documents & settings", "Document Retention Settings", "/admin/archive/retention", "Retention and deletion period"),
  S(121, "admin", "Staff, documents & settings", "Audit Log", "/admin/audit", "Searchable actions, filters"),
  S(122, "admin", "Staff, documents & settings", "Global Settings", "/admin/settings", "Commission, settlement, doc access rules"),
  S(123, "admin", "Staff, documents & settings", "Bulk Partner Import", "/admin/partners/import", "CSV template, preview, validation"),
  S(124, "admin", "Staff, documents & settings", "Announcements", "/admin/announcements", "Notices, dates, seen-by counts"),
  S(125, "admin", "Staff, documents & settings", "Admin Notifications", "/admin/notifications", "Delays, payments, activity, approvals"),
  S(126, "admin", "Staff, documents & settings", "Admin Profile & Settings", "/admin/profile", "Details, language, app lock, notifications"),

  // D. Additional
  S(127, "partner", "Additional", "Referral Message Thread", "/partner/referrals/sample/messages", "Partner ↔ admin thread per referral"),
  S(128, "partner", "Additional", "Duplicate Referral Warning", "/partner/new/duplicate", "Vehicle + service duplicate check"),
  S(129, "admin", "Additional", "Archived Document Access Request", "/admin/archive/requests", "Partner requests; admin approves/rejects"),
  S(130, "partner", "Additional", "Training Mode", "/partner/training", "Sample workflow, no real referrals"),
];

export function screenByRoute(route: string): ScreenDef | undefined {
  return SCREENS.find((s) => s.route === route);
}
