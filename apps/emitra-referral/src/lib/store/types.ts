import type { ReferralLineSnapshot } from "../commission";
import type { GlobalSettings } from "../settings";
import type { ReferralStatus } from "../referral";

export type Role = "admin_owner" | "admin_staff" | "partner_owner" | "partner_subuser";

/** Seven admin-staff permission groups (screen 114). */
export const STAFF_PERMS = ["referrals", "documents", "partners", "settlements", "analytics", "staff", "settings"] as const;
export type StaffPerm = (typeof STAFF_PERMS)[number];

/** eMitra sub-user permissions (screen 52). view_earnings is off by default. */
export const SUB_PERMS = ["create_referral", "upload_documents", "view_referrals", "view_earnings", "view_analytics"] as const;
export type SubPerm = (typeof SUB_PERMS)[number];

export interface User {
  id: string;
  name: string;
  mobile: string; // 10 digits
  email?: string;
  role: Role;
  partnerId?: string;
  active: boolean;
  staffPerms?: Record<StaffPerm, boolean>;
  preset?: "processor" | "accounts" | "manager" | "custom";
  subPerms?: Record<SubPerm, boolean>;
  lastActiveAt: number;
  joinedAt: number;
}

export type PartnerStatus = "pending_review" | "needs_info" | "active" | "suspended" | "deactivated";

export interface KycItem {
  key: string;
  name: string;
  status: "pending" | "uploaded" | "verified";
  docId?: string;
}

export interface Partner {
  id: string;
  code: string;
  centreName: string;
  area: string;
  city: string;
  address: string;
  ownerName: string;
  ownerMobile: string;
  status: PartnerStatus;
  statusReason?: string;
  missingInfo?: string[];
  statusHistory: { at: number; status: PartnerStatus; reason?: string; by: string }[];
  bank: { holder: string; bankName: string; account: string; ifsc: string; upi: string; verified: boolean };
  kyc: KycItem[];
  minSettlement: number | null;
  pauseWhenOverdue?: boolean;
  createdAt: number;
}

export interface Stage {
  id: string;
  name: string;
  customerLabel: string;
  notifyPartner: boolean;
  notifyCustomer: boolean;
}

export interface DocReq {
  id: string;
  name: string;
  nameHi?: string;
  required: boolean;
  formats: string[];
  sample?: string;
}

export interface InfoField {
  id: string;
  key: string;
  label: string;
  kind: "text" | "number" | "vehicle_no" | "chassis_no";
  required: boolean;
  enabled: boolean;
}

export interface Service {
  id: string;
  nameEn: string;
  nameHi: string;
  category: "RC" | "DL" | "Other";
  serviceFee: number; // paise
  govtFee: number; // paise
  turnaround: string;
  turnaroundDays: number;
  defaultRate: number | null;
  active: boolean;
  stages: Stage[];
  docs: DocReq[];
  fields: InfoField[];
}

export interface Rule {
  id: string;
  partnerId: string;
  serviceId: string | null;
  rate: number;
  effectiveFrom: number;
  createdAt: number;
  by: string;
}

export type DocStatus = "uploaded" | "approved" | "reupload" | "replaced";

export interface Doc {
  id: string;
  referralId: string;
  reqId: string;
  reqName: string;
  fileName: string;
  size: number;
  mime: string;
  pages: number;
  status: DocStatus;
  reason?: string;
  uploadedBy: string;
  uploadedAt: number;
  replacesId?: string;
  hasBlob: boolean;
}

export interface DocRequest {
  id: string;
  reqId?: string;
  name: string;
  reason: string;
  deadline: number;
  createdAt: number;
  by: string;
  resolvedAt?: number;
}

export interface StageEvent {
  at: number;
  stageIndex?: number;
  status?: ReferralStatus;
  label: string;
  note?: string;
  by: string;
  customerVisible: boolean;
}

export interface Activity {
  at: number;
  by: string;
  text: string;
  kind: "stage" | "admin" | "partner" | "system";
  internal?: boolean;
}

export interface Message {
  id: string;
  at: number;
  by: string;
  side: "partner" | "admin";
  text: string;
  attachment?: { name: string; size: number };
}

export interface Referral {
  id: string;
  partnerId: string;
  createdBy: string;
  customer: { name: string; mobile: string };
  vehicleNo: string;
  lines: ReferralLineSnapshot[];
  info: Record<string, Record<string, string>>;
  status: ReferralStatus;
  stageIndex: number;
  stageHistory: StageEvent[];
  activity: Activity[];
  messages: Message[];
  docRequests: DocRequest[];
  assignedTo?: string;
  expectedAt: number;
  delayReason?: string;
  rejectionReason?: string;
  cancelReason?: string;
  consentAt: number;
  consentLang: "en" | "hi";
  amountCollected: number;
  submittedAt: number;
  acceptedAt?: number;
  completedAt?: number;
  cancelledAt?: number;
  trackToken: string;
  docsPurged?: boolean;
}

export interface DraftDoc {
  id: string;
  serviceId: string;
  reqId: string;
  reqName: string;
  fileName: string;
  size: number;
  mime: string;
  pages: number;
  state: "saved" | "uploading" | "uploaded" | "waiting" | "failed";
  progress: number;
}

export interface Draft {
  id: string;
  partnerId: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
  serviceIds: string[];
  customer: { name: string; mobile: string };
  vehicleNo: string;
  info: Record<string, Record<string, string>>;
  docs: DraftDoc[];
  amountCollected: number | null;
  consent: boolean;
  consentLang: "en" | "hi";
  duplicateAcknowledged?: string;
  training?: boolean;
}

export interface Payment {
  id: string;
  partnerId: string;
  weekKey: string;
  amount: number;
  utr: string;
  hasProof: boolean;
  status: "submitted" | "verified" | "rejected" | "settled";
  submittedAt: number;
  submittedBy: string;
  verifiedAt?: number;
  verifiedBy?: string;
  settledAt?: number;
  reason?: string;
}

export interface Adjustment {
  id: string;
  partnerId: string;
  referralId?: string;
  type: "reversal" | "adjustment";
  amount: number; // signed effect on what the partner owes
  originalCommission?: number;
  reason: string;
  at: number;
  by: string;
}

export interface StatementMeta {
  carriedForward?: { at: number; by: string; reason: string; amount: number };
  reminders: { at: number; channel: "whatsapp" | "sms"; by: string }[];
}

export type NotifKind = "stage" | "doc_request" | "settlement" | "announcement" | "payment" | "partner" | "delay" | "approval";

export interface Notification {
  id: string;
  to: { userId?: string; partnerId?: string; admin?: boolean };
  kind: NotifKind;
  title: string;
  body: string;
  url: string;
  needsAction: boolean;
  at: number;
  readBy: string[];
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  audience: "all" | "active" | "overdue";
  effectiveFrom: number;
  createdAt: number;
  by: string;
  seenBy: string[];
}

export interface AuditEntry {
  id: string;
  at: number;
  actor: string;
  action: string;
  entity: string;
  entityId?: string;
  detail: string;
  reason?: string;
}

export interface ArchiveRequest {
  id: string;
  referralId: string;
  partnerId: string;
  requestedBy: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  at: number;
  decidedBy?: string;
  decidedAt?: number;
  note?: string;
}

export interface Prefs {
  lang: "en" | "hi";
  textSize: 0 | 1 | 2;
  appLock: boolean;
  pinHash?: string;
  biometricId?: string;
  lowData: boolean;
  notif: { stage: boolean; docs: boolean; settlement: boolean; announcements: boolean; whatsapp: boolean; sms: boolean; push: boolean };
  notifAsked: boolean;
  recentSearches: string[];
}

export interface Settings extends GlobalSettings {
  adminUpi: string;
  adminPayee: string;
  adminBank: { name: string; account: string; ifsc: string; holder: string };
  supportPhone: string;
  supportWhatsapp: string;
  reminders: {
    dayBefore: { on: boolean; channel: string };
    dueDay: { on: boolean; channel: string };
    afterDue: { on: boolean; channel: string; days: number };
    escalateAfterDays: number;
  };
}

export interface Onboarding {
  userMobile: string;
  partnerId: string;
}

export interface DB {
  version: number;
  seededAt: number;
  seq: number;
  settings: Settings;
  users: User[];
  partners: Partner[];
  services: Service[];
  rules: Rule[];
  referrals: Referral[];
  docs: Doc[];
  drafts: Draft[];
  payments: Payment[];
  adjustments: Adjustment[];
  statementMeta: Record<string, StatementMeta>;
  notifications: Notification[];
  announcements: Announcement[];
  audit: AuditEntry[];
  archiveRequests: ArchiveRequest[];
  prefs: Record<string, Prefs>;
}
