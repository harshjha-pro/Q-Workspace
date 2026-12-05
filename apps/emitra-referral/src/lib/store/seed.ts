import { rupees } from "../money";
import { DEFAULT_SETTINGS } from "../settings";
import { snapshotLine } from "../commission";
import { rulesInForce, statementsFor, DAY } from "./selectors";
import type {
  DB, DocReq, InfoField, Partner, Prefs, Referral, Service, Stage, StaffPerm, SubPerm, User, Doc, Payment, Notification,
} from "./types";
import { weekOf } from "../week";

export const DB_VERSION = 3;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEMO_OTP = "123456";

export const DEMO_ACCOUNTS = [
  { mobile: "9876543210", label: "eMitra owner", hint: "Shri Ram eMitra Centre" },
  { mobile: "9876511111", label: "eMitra sub-user", hint: "Ravi Kumar (operator)" },
  { mobile: "9000000001", label: "Admin (owner)", hint: "Full access" },
  { mobile: "9000000002", label: "Admin staff", hint: "Rakesh Kumar – Processor" },
  { mobile: "9811100099", label: "Partner under review", hint: "Soni eMitra Kendra" },
  { mobile: "9822200088", label: "Suspended partner", hint: "Patel Seva Kendra" },
];

const stages = (sid: string, list: [string, string][]): Stage[] =>
  list.map(([name, label], i) => ({ id: `${sid}-st${i + 1}`, name, customerLabel: label, notifyPartner: true, notifyCustomer: i > 0 }));

const STD_STAGES: [string, string][] = [
  ["Received", "Received"],
  ["Documents Verified", "Documents verified"],
  ["Submitted to RTO", "Submitted"],
  ["Approved", "Approved"],
  ["Delivered", "Delivered"],
];

const doc = (id: string, name: string, nameHi: string, required = true): DocReq => ({
  id, name, nameHi, required, formats: ["image/jpeg", "image/png", "application/pdf"],
});
const field = (id: string, key: string, label: string, kind: InfoField["kind"], required = true): InfoField => ({
  id, key, label, kind, required, enabled: true,
});

const D = {
  rc: doc("d-rc", "RC Copy", "आरसी कॉपी"),
  aadhaar: doc("d-aadhaar", "Aadhaar / Address Proof", "आधार / पता प्रमाण"),
  photo: doc("d-photo", "Customer Photo", "ग्राहक फोटो"),
  insurance: doc("d-ins", "Insurance Copy", "बीमा कॉपी"),
  form29: doc("d-f29", "Form 29/30 (signed)", "फॉर्म 29/30", false),
  dl: doc("d-dl", "Existing Driving Licence", "मौजूदा ड्राइविंग लाइसेंस"),
  medical: doc("d-med", "Medical Certificate (Form 1A)", "मेडिकल प्रमाणपत्र", false),
  fir: doc("d-fir", "FIR / Loss Report", "एफआईआर / गुमशुदगी रिपोर्ट"),
  noc: doc("d-noc", "Bank NOC (Form 35)", "बैंक एनओसी"),
  puc: doc("d-puc", "PUC Certificate", "पीयूसी प्रमाणपत्र"),
  addr: doc("d-addr", "New Address Proof", "नया पता प्रमाण"),
};
const F = {
  vehicle: field("f-veh", "vehicle_no", "Vehicle Number", "vehicle_no"),
  chassis: field("f-chs", "chassis_no", "Chassis Number (last 5)", "chassis_no"),
  engine: field("f-eng", "engine_no", "Engine Number", "text", false),
  year: field("f-yr", "mfg_year", "Manufacture Year", "number", false),
  dlno: field("f-dl", "dl_no", "DL Number", "text"),
  dob: field("f-dob", "dob", "Date of Birth (DD/MM/YYYY)", "text"),
};

function svc(
  id: string, nameEn: string, nameHi: string, category: Service["category"], fee: number, govt: number,
  turnaround: string, days: number, docs: DocReq[], fields: InfoField[], defaultRate: number | null = null, active = true,
): Service {
  return {
    id, nameEn, nameHi, category, serviceFee: rupees(fee), govtFee: rupees(govt), turnaround, turnaroundDays: days,
    defaultRate, active, stages: stages(id, STD_STAGES),
    docs: docs.map((d) => ({ ...d, id: `${id}-${d.id}` })),
    fields: fields.map((f) => ({ ...f, id: `${id}-${f.id}` })),
  };
}

export function seedServices(): Service[] {
  return [
    svc("transfer", "Transfer of Ownership", "स्वामित्व हस्तांतरण", "RC", 1000, 500, "5–7 Days", 7, [D.rc, D.aadhaar, D.photo, D.form29], [F.vehicle, F.chassis, F.year]),
    svc("dup-rc", "Duplicate RC", "डुप्लीकेट आरसी", "RC", 500, 300, "3–5 Days", 5, [D.rc, D.fir, D.aadhaar], [F.vehicle, F.chassis]),
    svc("fitness", "Vehicle Fitness", "वाहन फिटनेस", "RC", 800, 400, "3–5 Days", 5, [D.rc, D.insurance, D.puc], [F.vehicle, F.year]),
    svc("hypo", "Hypothecation Removal", "हाइपोथिकेशन हटाना", "RC", 700, 300, "5–7 Days", 7, [D.rc, D.noc, D.aadhaar], [F.vehicle, F.chassis], 15),
    svc("dl-renew", "Driving Licence Renewal", "ड्राइविंग लाइसेंस नवीनीकरण", "DL", 900, 400, "7–10 Days", 10, [D.dl, D.aadhaar, D.photo, D.medical], [F.dlno, F.dob]),
    svc("learner", "Learner's Licence", "लर्नर लाइसेंस", "DL", 600, 350, "3–5 Days", 5, [D.aadhaar, D.photo, D.medical], [F.dob]),
    svc("address", "Change of Address", "पता परिवर्तन", "Other", 600, 200, "5–7 Days", 7, [D.rc, D.addr, D.aadhaar], [F.vehicle]),
    svc("permit", "National Permit", "राष्ट्रीय परमिट", "Other", 1200, 800, "10–15 Days", 15, [D.rc, D.insurance], [F.vehicle], null, false),
  ];
}

const allStaff = (v: boolean): Record<StaffPerm, boolean> => ({
  referrals: v, documents: v, partners: v, settlements: v, analytics: v, staff: v, settings: v,
});

export const PRESETS: Record<"processor" | "accounts" | "manager", Record<StaffPerm, boolean>> = {
  processor: { ...allStaff(false), referrals: true, documents: true, analytics: true },
  accounts: { ...allStaff(false), settlements: true, analytics: true, partners: true },
  manager: { ...allStaff(true), staff: false, settings: false },
};

export const DEFAULT_SUB_PERMS: Record<SubPerm, boolean> = {
  create_referral: true, upload_documents: true, view_referrals: true, view_earnings: false, view_analytics: false,
};

export const defaultPrefs = (lang: "en" | "hi" = "en"): Prefs => ({
  lang, textSize: 0, appLock: false, lowData: false, notifAsked: false, recentSearches: [],
  notif: { stage: true, docs: true, settlement: true, announcements: true, whatsapp: true, sms: true, push: true },
});

const FIRST = ["Rahul", "Neha", "Suresh", "Priya", "Amit", "Pooja", "Vikram", "Sunita", "Rajesh", "Kavita", "Mahesh", "Anita", "Deepak", "Rekha", "Sanjay", "Meena", "Manoj", "Geeta", "Ashok", "Seema", "Ramesh", "Lalita", "Naresh", "Kiran"];
const LAST = ["Sharma", "Verma", "Kumar", "Meena", "Gupta", "Singh", "Jain", "Choudhary", "Yadav", "Agarwal", "Saini", "Rathore", "Mehta", "Joshi"];
const RTO = ["RJ14", "RJ45", "RJ20", "RJ02", "RJ27", "RJ19"];

function partner(id: string, code: string, centreName: string, area: string, city: string, owner: string, mobile: string, created: number, status: Partner["status"] = "active"): Partner {
  return {
    id, code, centreName, area, city, address: `Shop No. ${(code.charCodeAt(5) % 30) + 1}, Main Market, ${area}, ${city}`,
    ownerName: owner, ownerMobile: mobile, status, statusHistory: [{ at: created, status: "active", by: "u-admin" }],
    bank: {
      holder: owner, bankName: ["HDFC Bank", "SBI", "ICICI Bank", "Axis Bank"][code.length % 4], account: `50100${mobile.slice(-6)}1234`,
      ifsc: "HDFC0001234", upi: `${owner.split(" ")[0].toLowerCase()}@okhdfcbank`, verified: status === "active",
    },
    kyc: [
      { key: "aadhaar", name: "Aadhaar Card", status: "verified" },
      { key: "shop", name: "Shop Licence", status: "verified" },
      { key: "pan", name: "PAN Card", status: "verified" },
      { key: "address", name: "Address Proof", status: "verified" },
    ],
    minSettlement: null,
    createdAt: created,
  };
}

export function createSeed(now = Date.now()): DB {
  const r = rng(20261205);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const services = seedServices();
  const start = now - 400 * DAY;

  const partners: Partner[] = [
    partner("p-shriram", "EM-1023", "Shri Ram eMitra Centre", "Vaishali Nagar", "Jaipur", "Ramesh Kumar", "9876543210", start),
    partner("p-sharma", "EM-1024", "Sharma eMitra Centre", "Mansarovar", "Jaipur", "Mukesh Sharma", "9829011111", start),
    partner("p-gupta", "EM-1043", "Gupta Digital Seva", "Raja Park", "Jaipur", "Anil Gupta", "9829022222", start + 20 * DAY),
    partner("p-verma", "EM-1007", "Verma eMitra Centre", "Tonk Road", "Jaipur", "Sunil Verma", "9829033333", start + 30 * DAY),
    partner("p-rathi", "EM-1098", "Rathi Services", "Malviya Nagar", "Jaipur", "Pankaj Rathi", "9829044444", start + 60 * DAY),
    partner("p-singh", "EM-1011", "Singh eMitra", "Sanganer", "Jaipur", "Harpal Singh", "9829055555", start + 90 * DAY),
    partner("p-sharda", "EM-1052", "Maa Sharda eMitra", "Pratap Nagar", "Jaipur", "Sharda Devi", "9829066666", start + 100 * DAY),
    partner("p-ganpati", "EM-1060", "Ganpati Service Point", "Jhotwara", "Jaipur", "Ganesh Saini", "9829077777", start + 150 * DAY),
    partner("p-balaji", "EM-1234", "Shree Balaji eMitra", "Jaipur Main", "Jaipur", "Rakesh Soni", "9876500001", start + 200 * DAY),
    partner("p-rk", "EM-1101", "RK Digital Seva", "Tonk Road", "Tonk", "Rajkumar Jain", "9829088888", start + 220 * DAY),
  ];
  const pending = partner("p-soni", "EM-1301", "Soni eMitra Kendra", "Chomu", "Jaipur", "Rakesh Soni", "9811100099", now - 1 * DAY, "pending_review");
  pending.statusHistory = [{ at: now - DAY, status: "pending_review", by: "u-soni" }];
  pending.kyc = pending.kyc.map((k) => (k.key === "pan" ? { ...k, status: "pending" } : { ...k, status: "uploaded" }));
  const suspended = partner("p-patel", "EM-1077", "Patel Seva Kendra", "Ajmer Road", "Jaipur", "Dinesh Patel", "9822200088", start + 40 * DAY, "suspended");
  suspended.statusReason = "Incomplete KYC documents";
  suspended.statusHistory.push({ at: now - 10 * DAY, status: "suspended", reason: "Incomplete KYC documents", by: "u-admin" });
  suspended.kyc = suspended.kyc.map((k) => (k.key === "pan" ? { ...k, status: "pending" } : k));
  partners.push(pending, suspended);
  partners.find((p) => p.id === "p-balaji")!.kyc[2].status = "pending";

  const users: User[] = [
    { id: "u-admin", name: "Admin User", mobile: "9000000001", email: "admin@emitra.in", role: "admin_owner", active: true, lastActiveAt: now, joinedAt: start },
    { id: "u-rakesh", name: "Rakesh Kumar", mobile: "9000000002", role: "admin_staff", active: true, staffPerms: PRESETS.processor, preset: "processor", lastActiveAt: now - 2 * 3600e3, joinedAt: now - 23 * DAY },
    { id: "u-pooja", name: "Pooja Sharma", mobile: "9000000003", role: "admin_staff", active: true, staffPerms: PRESETS.accounts, preset: "accounts", lastActiveAt: now - DAY, joinedAt: start + 10 * DAY },
    { id: "u-amit", name: "Amit Meena", mobile: "9000000004", role: "admin_staff", active: true, staffPerms: PRESETS.manager, preset: "manager", lastActiveAt: now - 2 * DAY, joinedAt: start + 40 * DAY },
    { id: "u-sunita", name: "Sunita Kapoor", mobile: "9000000005", role: "admin_staff", active: true, staffPerms: PRESETS.processor, preset: "processor", lastActiveAt: now - 3 * DAY, joinedAt: start + 90 * DAY },
    { id: "u-shriram", name: "Ramesh Kumar", mobile: "9876543210", role: "partner_owner", partnerId: "p-shriram", active: true, lastActiveAt: now, joinedAt: start },
    { id: "u-ravi", name: "Ravi Kumar", mobile: "9876511111", role: "partner_subuser", partnerId: "p-shriram", active: true, subPerms: { ...DEFAULT_SUB_PERMS }, lastActiveAt: now - 2 * 3600e3, joinedAt: start + 30 * DAY },
    { id: "u-suman", name: "Suman Sharma", mobile: "9876522222", role: "partner_subuser", partnerId: "p-shriram", active: true, subPerms: { ...DEFAULT_SUB_PERMS, view_analytics: true }, lastActiveAt: now - DAY, joinedAt: start + 60 * DAY },
    { id: "u-amitsingh", name: "Amit Singh", mobile: "9876533333", role: "partner_subuser", partnerId: "p-shriram", active: false, subPerms: { ...DEFAULT_SUB_PERMS }, lastActiveAt: now - 3 * DAY, joinedAt: start + 90 * DAY },
    { id: "u-soni", name: "Rakesh Soni", mobile: "9811100099", role: "partner_owner", partnerId: "p-soni", active: true, lastActiveAt: now - DAY, joinedAt: now - DAY },
    { id: "u-patel", name: "Dinesh Patel", mobile: "9822200088", role: "partner_owner", partnerId: "p-patel", active: true, lastActiveAt: now - 10 * DAY, joinedAt: start + 40 * DAY },
  ];
  for (const p of partners) {
    if (users.some((u) => u.partnerId === p.id)) continue;
    users.push({ id: `u-${p.id.slice(2)}`, name: p.ownerName, mobile: p.ownerMobile, role: "partner_owner", partnerId: p.id, active: true, lastActiveAt: now - DAY, joinedAt: p.createdAt });
  }

  const rules = [
    { id: "rule-1", partnerId: "p-gupta", serviceId: null, rate: 22, effectiveFrom: start, createdAt: start, by: "u-admin" },
    { id: "rule-2", partnerId: "p-gupta", serviceId: "transfer", rate: 25, effectiveFrom: start, createdAt: start, by: "u-admin" },
    { id: "rule-3", partnerId: "p-sharma", serviceId: "address", rate: 18, effectiveFrom: start, createdAt: start, by: "u-admin" },
    { id: "rule-4", partnerId: "p-verma", serviceId: "dl-renew", rate: 18, effectiveFrom: start, createdAt: start, by: "u-admin" },
    { id: "rule-5", partnerId: "p-shriram", serviceId: "transfer", rate: 25, effectiveFrom: start + 200 * DAY, createdAt: start + 200 * DAY, by: "u-admin" },
  ];

  const settings = {
    ...DEFAULT_SETTINGS,
    adminUpi: "emitraworkspace@okaxis",
    adminPayee: "eMitra Referral Workspace",
    adminBank: { name: "Axis Bank", account: "921020045678123", ifsc: "UTIB0000123", holder: "QEPEX Registrations" },
    supportPhone: "18001234567",
    supportWhatsapp: "9876543210",
    reminders: {
      dayBefore: { on: true, channel: "WhatsApp" },
      dueDay: { on: true, channel: "SMS + WhatsApp" },
      afterDue: { on: true, channel: "SMS", days: 3 },
      escalateAfterDays: 7,
    },
  };

  const referrals: Referral[] = [];
  const docs: Doc[] = [];
  let seq = 23800;
  const staffIds = ["u-rakesh", "u-sunita", "u-amit"];
  const activeServices = services.filter((s) => s.active);
  const weeklyRate: Record<string, number> = {
    "p-shriram": 4, "p-sharma": 3.4, "p-gupta": 3, "p-verma": 2.4, "p-rathi": 2, "p-singh": 1.6, "p-sharda": 1.8,
    "p-ganpati": 1.2, "p-balaji": 2.6, "p-rk": 2, "p-patel": 1,
  };
  const skew = [0.3, 0.16, 0.12, 0.08, 0.14, 0.08, 0.12];

  for (const p of partners) {
    const perWeek = weeklyRate[p.id];
    if (!perWeek) continue;
    const owner = users.find((u) => u.partnerId === p.id && u.role === "partner_owner")!;
    const stopAt = p.id === "p-patel" ? now - 12 * DAY : p.id === "p-ganpati" ? now - 40 * DAY : now;
    for (let t = p.createdAt + DAY; t < stopAt; t += DAY) {
      const growth = 0.6 + 0.6 * ((t - start) / (now - start));
      if (r() > (perWeek / 7) * growth) continue;
      const at = t + Math.floor(r() * 10 * 3600e3) + 4 * 3600e3;
      if (at > now - 30 * 60e3) continue;
      // choose 1 (rarely 2) services, skewed
      let x = r(), idx = 0;
      for (; idx < skew.length - 1; idx++) { x -= skew[idx]; if (x < 0) break; }
      const chosen = [activeServices[idx]];
      if (r() < 0.08) chosen.push(activeServices[(idx + 2) % activeServices.length]);
      const inForce = rulesInForce(rules, at);
      const lines = chosen.map((s) => snapshotLine(p.id, { id: s.id, defaultCommissionRate: s.defaultRate, name: s.nameEn, serviceFee: s.serviceFee, governmentFee: s.govtFee }, inForce, 20));
      const collected = lines.reduce((a, l) => a + l.serviceFee + l.governmentFee, 0);
      const age = now - at;
      const svc0 = chosen[0];
      const turnaround = svc0.turnaroundDays * DAY;
      const roll = r();
      let status: Referral["status"];
      let stageIndex = 0;
      let completedAt: number | undefined;
      if (roll < 0.04) status = "rejected";
      else if (age > turnaround + 2 * DAY || (age > turnaround * 0.6 && roll < 0.5)) {
        status = "completed";
        completedAt = Math.min(now - 3600e3, at + turnaround * (0.5 + r() * 0.7));
        stageIndex = svc0.stages.length - 1;
      } else if (age < 6 * 3600e3) status = "submitted";
      else if (roll < 0.14) { status = "needs_action"; stageIndex = 1; }
      else { status = "in_progress"; stageIndex = Math.min(svc0.stages.length - 2, Math.floor((age / turnaround) * 4)); }
      const name = `${pick(FIRST)} ${pick(LAST)}`;
      const id = `EM-${seq++}`;
      const vehicleNo = `${pick(RTO)}${String.fromCharCode(65 + Math.floor(r() * 26))}${String.fromCharCode(65 + Math.floor(r() * 26))}${1000 + Math.floor(r() * 8999)}`;
      const createdBy = p.id === "p-shriram" && r() < 0.3 ? "u-ravi" : owner.id;
      const stageHistory: Referral["stageHistory"] = [{ at, stageIndex: 0, status: "submitted", label: svc0.stages[0].customerLabel, by: createdBy, customerVisible: true }];
      const activity: Referral["activity"] = [{ at, by: createdBy, text: "Referral created", kind: "partner" }];
      const steps = status === "completed" ? svc0.stages.length - 1 : status === "rejected" ? 0 : stageIndex;
      const endAt = completedAt ?? Math.min(now - 60e3, at + age * 0.9);
      const assigned = status === "submitted" ? undefined : pick(staffIds);
      for (let i = 1; i <= steps; i++) {
        const st = at + ((endAt - at) * i) / Math.max(1, steps);
        stageHistory.push({ at: st, stageIndex: i, status: "in_progress", label: svc0.stages[i].customerLabel, by: assigned ?? "u-admin", customerVisible: true });
        activity.push({ at: st, by: assigned ?? "u-admin", text: `Stage updated → ${svc0.stages[i].name}`, kind: "stage" });
      }
      if (status === "completed") {
        stageHistory.push({ at: completedAt!, status: "completed", label: "Completed", by: assigned ?? "u-admin", customerVisible: true });
        activity.push({ at: completedAt!, by: assigned ?? "u-admin", text: "Referral completed – commission confirmed", kind: "system" });
      }
      const ref: Referral = {
        id, partnerId: p.id, createdBy, customer: { name, mobile: `9${Math.floor(100000000 + r() * 899999999)}` }, vehicleNo,
        lines, info: Object.fromEntries(chosen.map((s) => [s.id, { vehicle_no: vehicleNo, chassis_no: String(10000 + Math.floor(r() * 89999)), mfg_year: String(2008 + Math.floor(r() * 16)) }])),
        status, stageIndex, stageHistory, activity, messages: [], docRequests: [], assignedTo: assigned,
        expectedAt: at + turnaround, consentAt: at, consentLang: r() < 0.6 ? "hi" : "en", amountCollected: collected,
        submittedAt: at, acceptedAt: status === "submitted" ? undefined : at + 3600e3, completedAt, trackToken: Math.floor(r() * 1e12).toString(36),
      };
      if (status === "rejected") {
        ref.rejectionReason = pick(["Vehicle has pending challan; clear challan first.", "RC owner name does not match Aadhaar.", "Duplicate of an existing application at RTO."]);
        ref.stageHistory.push({ at: at + 5 * 3600e3, status: "rejected", label: "Rejected", by: "u-rakesh", customerVisible: true });
        ref.activity.push({ at: at + 5 * 3600e3, by: "u-rakesh", text: `Rejected: ${ref.rejectionReason}`, kind: "admin" });
      }
      if (status === "needs_action") {
        const req = svc0.docs[0];
        ref.docRequests.push({ id: `dr-${id}`, reqId: req.id, name: req.name, reason: `${req.name} image is not clear. Please upload a clearer copy.`, deadline: now + 3 * DAY, createdAt: at + 8 * 3600e3, by: assigned ?? "u-rakesh" });
        ref.activity.push({ at: at + 8 * 3600e3, by: assigned ?? "u-rakesh", text: `Requested re-upload: ${req.name}`, kind: "admin" });
        ref.messages.push({ id: `m-${id}`, at: at + 8 * 3600e3, by: assigned ?? "u-rakesh", side: "admin", text: `The ${req.name} is not clear. Please upload a clearer copy.` });
      }
      if (age > 200 * DAY) ref.docsPurged = true;
      else {
        const reqs = [...new Map(chosen.flatMap((s) => s.docs).map((d) => [d.id, d])).values()].filter((d) => d.required);
        reqs.forEach((q, i) => {
          const reup = status === "needs_action" && i === 0;
          docs.push({
            id: `doc-${id}-${i}`, referralId: id, reqId: q.id, reqName: q.name,
            fileName: `${q.name.split(/[ /]/)[0].toLowerCase()}_${id.slice(3)}.${i === 2 ? "jpg" : "pdf"}`,
            size: 120_000 + Math.floor(r() * 300_000), mime: i === 2 ? "image/jpeg" : "application/pdf", pages: 1,
            status: reup ? "reupload" : status === "completed" || stageIndex >= 1 ? "approved" : "uploaded",
            reason: reup ? "Image is blurred" : undefined, uploadedBy: createdBy, uploadedAt: at, hasBlob: false,
          });
        });
      }
      referrals.push(ref);
    }
  }

  // Make a few delayed cases and one demo referral that matches the mockups.
  const sr = referrals.filter((x) => x.partnerId === "p-shriram");
  const lastActive = sr.filter((x) => x.status === "in_progress").slice(-3);
  lastActive.forEach((x, i) => { if (i === 0) { x.expectedAt = now - 2 * DAY; x.delayReason = "RTO server downtime; file is in queue."; } });

  // Payments / settlement states.
  const payments: Payment[] = [];
  const statementMeta: DB["statementMeta"] = {};
  const lastWeek = weekOf(new Date(now - 7 * DAY));
  const tmp: DB = {
    version: DB_VERSION, seededAt: now, seq, settings, users, partners, services, rules, referrals, docs, drafts: [], payments,
    adjustments: [], statementMeta, notifications: [], announcements: [], audit: [], archiveRequests: [], prefs: {},
  };
  for (const p of partners) {
    const sts = statementsFor(tmp, p.id, now);
    for (const s of sts) {
      if (s.net <= 0 || s.status === "carried_forward") continue;
      const isLast = s.weekKey === lastWeek.key;
      const twoAgo = s.weekStart.getTime() >= now - 21 * DAY;
      if (p.id === "p-sharda" && twoAgo) continue; // overdue
      if (p.id === "p-patel") continue; // overdue + suspended
      if (isLast && ["p-shriram", "p-rathi", "p-singh", "p-rk"].includes(p.id)) continue; // generated, due
      const utr = `${["AXIS", "HDFC", "SBIN", "ICIC"][s.net % 4]}${String(25548712 + s.net).slice(0, 8)}`;
      const submittedAt = s.generatedAt.getTime() + DAY;
      if (isLast && ["p-sharma", "p-gupta", "p-verma"].includes(p.id)) {
        payments.push({ id: `pay-${p.id}-${s.weekKey}`, partnerId: p.id, weekKey: s.weekKey, amount: s.net, utr, hasProof: true, status: "submitted", submittedAt: Math.min(now - 3600e3, submittedAt), submittedBy: `u-${p.id.slice(2)}` });
        continue;
      }
      payments.push({ id: `pay-${p.id}-${s.weekKey}`, partnerId: p.id, weekKey: s.weekKey, amount: s.net, utr, hasProof: r() < 0.7, status: "settled", submittedAt, submittedBy: `u-${p.id.slice(2)}`, verifiedAt: submittedAt + DAY, verifiedBy: "u-pooja", settledAt: submittedAt + DAY });
    }
  }

  // One historical reversal.
  const cancelled = referrals.find((x) => x.partnerId === "p-shriram" && x.status === "completed" && now - (x.completedAt ?? 0) > 60 * DAY);
  const adjustments: DB["adjustments"] = [];
  if (cancelled) {
    const comm = cancelled.lines.reduce((a, l) => a + l.commission, 0);
    cancelled.status = "cancelled";
    cancelled.cancelReason = "Customer cancelled; refund processed";
    cancelled.cancelledAt = (cancelled.completedAt ?? now) + 2 * DAY;
    adjustments.push({ id: "adj-1", partnerId: "p-shriram", referralId: cancelled.id, type: "reversal", amount: comm, originalCommission: comm, reason: "Refund processed", at: cancelled.cancelledAt, by: "u-pooja" });
  }

  const notifications: Notification[] = [];
  const n = (to: Notification["to"], kind: Notification["kind"], title: string, body: string, url: string, at: number, needsAction = false) =>
    notifications.push({ id: `n-${notifications.length + 1}`, to, kind, title, body, url, needsAction, at, readBy: [] });
  for (const x of sr.filter((x) => x.status === "needs_action")) n({ partnerId: "p-shriram" }, "doc_request", "Document required", `${x.id}: ${x.docRequests[0]?.reason ?? "Upload document"}`, `/partner/referral/request/?id=${x.id}`, x.docRequests[0]?.createdAt ?? now, true);
  for (const x of sr.filter((x) => x.status === "in_progress").slice(-3)) n({ partnerId: "p-shriram" }, "stage", `Referral ${x.id} updated`, `Now at ${x.stageHistory[x.stageHistory.length - 1].label}`, `/partner/referral/?id=${x.id}`, x.stageHistory[x.stageHistory.length - 1].at);
  n({ partnerId: "p-shriram" }, "settlement", "Payment reminder", "Your weekly statement is due. Please pay before the due date.", "/partner/money/", lastWeek.end.getTime() + 3600e3, true);
  n({ partnerId: "p-shriram" }, "announcement", "New service added", "Hypothecation Removal is now available for referral.", "/partner/services/", now - 2 * DAY);
  n({ admin: true }, "delay", "Delayed cases", "Some referrals are past their expected completion date.", "/admin/attention/", now - 2 * 3600e3, true);
  n({ admin: true }, "payment", "Payment submitted", "3 partners submitted payments for verification.", "/admin/settlements/verify/", now - 3 * 3600e3, true);
  n({ admin: true }, "partner", "New partner joined", "Soni eMitra Kendra submitted onboarding for approval.", "/admin/partners/?f=pending", now - DAY, true);

  const announcements = [
    { id: "ann-1", title: "System Maintenance", message: "Services may be unavailable on Sunday night from 11 PM to 1 AM.", audience: "all" as const, effectiveFrom: now - 3 * DAY, createdAt: now - 3 * DAY, by: "u-admin", seenBy: ["u-sharma", "u-gupta", "u-verma"] },
  ];

  const prefs: DB["prefs"] = {};
  for (const u of users) prefs[u.id] = { ...defaultPrefs(), notifAsked: true };

  const audit: DB["audit"] = [
    { id: "a-1", at: now - 20 * 3600e3, actor: "u-pooja", action: "doc.upload", entity: "document", detail: "Document uploaded for " + (sr[sr.length - 1]?.id ?? "") },
    { id: "a-2", at: now - 21 * 3600e3, actor: "u-rakesh", action: "doc.view", entity: "document", detail: "Document viewed" },
    { id: "a-3", at: now - 4 * DAY, actor: "u-admin", action: "settings.change", entity: "settings", detail: "Settings changed: overdue grace period 3 days" },
  ];

  const archiveRequests: DB["archiveRequests"] = [];
  const archivedRef = sr.find((x) => x.completedAt && now - x.completedAt > 95 * DAY && !x.docsPurged);
  if (archivedRef) archiveRequests.push({ id: "ar-1", referralId: archivedRef.id, partnerId: "p-shriram", requestedBy: "u-shriram", reason: "Customer needs a copy of RC for insurance claim", status: "pending", at: now - 5 * 3600e3 });

  return { ...tmp, seq, payments, adjustments, notifications, announcements, prefs, audit, archiveRequests };
}
