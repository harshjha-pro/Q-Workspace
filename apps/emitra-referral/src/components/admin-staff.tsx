"use client";

import type { StaffPerm } from "@/lib/store/types";

export const PERM_INFO: Record<StaffPerm, { en: string; hi: string; view: string; manage: string }> = {
  referrals: { en: "Referrals", hi: "रेफ़रल", view: "Queue, referral details, board", manage: "Accept/reject, stages, assignment, document requests" },
  documents: { en: "Documents", hi: "दस्तावेज़", view: "Customer documents, archive", manage: "Approve / request re-upload, archive access requests" },
  partners: { en: "Partners", hi: "पार्टनर", view: "Partner list, profiles, KYC, bank", manage: "Add, approve, suspend partners; announcements" },
  settlements: { en: "Settlements", hi: "सेटलमेंट", view: "Dues, statements, payments", manage: "Verify/reject payments, settle, reminders, reversals" },
  analytics: { en: "Analytics & reports", hi: "विश्लेषण और रिपोर्ट", view: "Dashboards and charts", manage: "Export CSV/PDF reports" },
  staff: { en: "Staff", hi: "स्टाफ़", view: "Staff list and roles", manage: "Invite staff, change permissions" },
  settings: { en: "Settings", hi: "सेटिंग", view: "Services, commission, global settings", manage: "Change services, rates, settlement rules, retention" },
};
