"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { produce, type Draft as Imm } from "immer";
import { get as idbGet, set as idbSet, del as idbDel } from "idb-keyval";
import { snapshotLine } from "../commission";
import { normaliseVehicleNo } from "../referral";
import { createSeed, DB_VERSION, defaultPrefs, DEFAULT_SUB_PERMS, PRESETS } from "./seed";
import { DAY, rulesInForce, referralTotalsOf, isPartnerRole } from "./selectors";
import type {
  DB, Draft, Notification, Partner, Prefs, Referral, Rule, Service, Stage, DocReq, InfoField, User, Doc, Settings,
} from "./types";

const DB_KEY = "emr.db";
const SESSION_KEY = "emr.session";
const UNLOCK_KEY = "emr.unlocked";

export const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

type Mut = Imm<DB>;

interface Ctx {
  ready: boolean;
  db: DB;
  me: User | null;
  partner: Partner | null;
  prefs: Prefs;
  unlocked: boolean;
  setUnlocked: (v: boolean) => void;
  act: ReturnType<typeof buildActions>;
}

const StoreCtx = createContext<Ctx | null>(null);

function buildActions(
  mutate: (fn: (d: Mut) => void) => DB,
  getDb: () => DB,
  getMe: () => User | null,
  setSession: (id: string | null) => void,
) {
  const meId = () => getMe()?.id ?? "system";
  const audit = (d: Mut, action: string, entity: string, detail: string, entityId?: string, reason?: string) => {
    d.audit.unshift({ id: uid("a"), at: Date.now(), actor: meId(), action, entity, entityId, detail, reason });
  };
  const pushQueue: { title: string; body: string; url: string; to: Notification["to"] }[] = [];
  const notify = (d: Mut, to: Notification["to"], kind: Notification["kind"], title: string, body: string, url: string, needsAction = false) => {
    d.notifications.unshift({ id: uid("n"), to, kind, title, body, url, needsAction, at: Date.now(), readBy: [] });
    pushQueue.push({ title, body, url, to });
  };
  const flushPush = () => {
    const me = getMe();
    const items = pushQueue.splice(0);
    if (!me || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const prefs = getDb().prefs[me.id];
    if (prefs && !prefs.notif.push) return;
    for (const it of items) {
      const mine = it.to.userId === me.id || (it.to.partnerId && it.to.partnerId === me.partnerId) || (it.to.admin && !isPartnerRole(me));
      if (!mine) continue;
      navigator.serviceWorker?.getRegistration().then((reg) => {
        if (reg) reg.showNotification(it.title, { body: it.body, icon: "/icons/icon.svg", data: { url: it.url } });
        else new Notification(it.title, { body: it.body });
      });
    }
  };
  const m = (fn: (d: Mut) => void) => {
    const r = mutate(fn);
    flushPush();
    return r;
  };
  const ref = (d: Mut, id: string) => {
    const r = d.referrals.find((x) => x.id === id);
    if (!r) throw new Error(`Referral ${id} not found`);
    return r;
  };
  const svcOf = (d: DB | Mut, id: string) => d.services.find((s) => s.id === id)!;

  return {
    /* ── session ── */
    login(userId: string) {
      m((d) => {
        const u = d.users.find((x) => x.id === userId)!;
        u.lastActiveAt = Date.now();
        if (!d.prefs[userId]) d.prefs[userId] = defaultPrefs();
        audit(d, "auth.login", "user", `${u.name} logged in`, userId);
      });
      setSession(userId);
    },
    logout() {
      setSession(null);
      sessionStorage.removeItem(UNLOCK_KEY);
    },
    async resetDemo() {
      await idbDel(DB_KEY);
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.clear();
      location.href = "/";
    },

    /* ── onboarding (screens 5–6) ── */
    submitOnboarding(mobile: string, f: { centreName: string; address: string; city: string; ownerName: string; email?: string; upi: string; bankName: string; account: string; ifsc: string; holder: string; kyc: string[] }) {
      let userId = "";
      m((d) => {
        const existing = d.users.find((u) => u.mobile === mobile);
        const pid = existing?.partnerId ?? uid("p");
        const code = `EM-${1300 + d.partners.length}`;
        const kyc = [
          { key: "aadhaar", name: "Aadhaar Card" }, { key: "shop", name: "Shop Licence" },
          { key: "pan", name: "PAN Card" }, { key: "address", name: "Address Proof" },
        ].map((k) => ({ ...k, status: f.kyc.includes(k.key) ? ("uploaded" as const) : ("pending" as const) }));
        const p: Partner = {
          id: pid, code, centreName: f.centreName, area: f.address, city: f.city, address: f.address, ownerName: f.ownerName, ownerMobile: mobile,
          status: "pending_review", statusHistory: [{ at: Date.now(), status: "pending_review", by: existing?.id ?? "self" }],
          bank: { holder: f.holder || f.ownerName, bankName: f.bankName, account: f.account, ifsc: f.ifsc, upi: f.upi, verified: false },
          kyc, minSettlement: null, createdAt: Date.now(),
        };
        const i = d.partners.findIndex((x) => x.id === pid);
        if (i >= 0) {
          p.code = d.partners[i].code;
          p.statusHistory = [...d.partners[i].statusHistory, { at: Date.now(), status: "pending_review", reason: "Resubmitted", by: existing!.id }];
          d.partners[i] = p;
        } else d.partners.push(p);
        if (existing) {
          userId = existing.id;
          existing.name = f.ownerName;
        } else {
          userId = uid("u");
          d.users.push({ id: userId, name: f.ownerName, mobile, email: f.email, role: "partner_owner", partnerId: pid, active: true, lastActiveAt: Date.now(), joinedAt: Date.now() });
          d.prefs[userId] = defaultPrefs();
        }
        notify(d, { admin: true }, "approval", "Partner approval pending", `${f.centreName} submitted onboarding details`, `/admin/partner/?id=${pid}`, true);
        audit(d, "partner.onboard", "partner", `${f.centreName} submitted onboarding`, pid);
      });
      setSession(userId);
      return userId;
    },

    /* ── prefs & notifications ── */
    setPrefs(userId: string, p: Partial<Prefs>) {
      m((d) => {
        d.prefs[userId] = { ...(d.prefs[userId] ?? defaultPrefs()), ...p } as Prefs;
      });
    },
    markRead(ids: string[]) {
      const me = meId();
      m((d) => d.notifications.forEach((n) => ids.includes(n.id) && !n.readBy.includes(me) && n.readBy.push(me)));
    },
    addRecentSearch(q: string) {
      const me = meId();
      m((d) => {
        const p = (d.prefs[me] ??= defaultPrefs());
        p.recentSearches = [q, ...p.recentSearches.filter((x) => x !== q)].slice(0, 6);
      });
    },
    testPush() {
      m((d) => notify(d, { userId: meId() }, "announcement", "Test notification", "Push notifications are working.", "/"));
    },

    /* ── drafts (screens 14–24, 56, 130) ── */
    createDraft(partnerId: string, training = false) {
      const id = uid(training ? "train" : "draft");
      m((d) => {
        d.drafts.push({
          id, partnerId, createdBy: meId(), createdAt: Date.now(), updatedAt: Date.now(), serviceIds: [], customer: { name: "", mobile: "" },
          vehicleNo: "", info: {}, docs: [], amountCollected: null, consent: false, consentLang: "hi", training,
        });
      });
      return id;
    },
    updateDraft(id: string, fn: (dr: Imm<Draft>) => void) {
      m((d) => {
        const dr = d.drafts.find((x) => x.id === id);
        if (!dr) return;
        fn(dr);
        dr.updatedAt = Date.now();
      });
    },
    deleteDraft(id: string) {
      m((d) => {
        d.drafts = d.drafts.filter((x) => x.id !== id);
      });
    },
    async saveBlob(id: string, blob: Blob) {
      await idbSet(`blob:${id}`, blob);
    },

    /** Submit a draft: lock commission rates, record consent and create the referral (screen 22 → 23). */
    submitDraft(draftId: string): string {
      const db = getDb();
      const dr = db.drafts.find((x) => x.id === draftId);
      if (!dr) throw new Error("Draft not found");
      if (!dr.consent) throw new Error("Customer consent is required");
      if (!dr.serviceIds.length) throw new Error("Select at least one service");
      const partner = db.partners.find((p) => p.id === dr.partnerId)!;
      if (partner.status !== "active") throw new Error("Your account is not active");
      const now = Date.now();
      const services = dr.serviceIds.map((s) => svcOf(db, s));
      for (const s of services)
        for (const q of s.docs.filter((q) => q.required))
          if (!dr.docs.some((x) => x.reqId === q.id || x.reqName === q.name)) throw new Error(`Missing document: ${q.name}`);
      const inForce = rulesInForce(db.rules, now);
      const lines = services.map((s) =>
        snapshotLine(dr.partnerId, { id: s.id, defaultCommissionRate: s.defaultRate, name: s.nameEn, serviceFee: s.serviceFee, governmentFee: s.govtFee }, inForce, db.settings.defaultCommissionRate),
      );
      const id = `EM-${db.seq + 1}`;
      const turnaround = Math.max(...services.map((s) => s.turnaroundDays)) * DAY;
      const r: Referral = {
        id, partnerId: dr.partnerId, createdBy: meId(), customer: { ...dr.customer }, vehicleNo: normaliseVehicleNo(dr.vehicleNo),
        lines, info: dr.info, status: "submitted", stageIndex: 0,
        stageHistory: [{ at: now, stageIndex: 0, status: "submitted", label: services[0].stages[0]?.customerLabel ?? "Received", by: meId(), customerVisible: true }],
        activity: [{ at: now, by: meId(), text: "Referral submitted", kind: "partner" }, { at: now, by: "system", text: `Commission locked: ${lines.map((l) => `${l.serviceName} ${l.lockedRate}%`).join(", ")}`, kind: "system" }],
        messages: [], docRequests: [], expectedAt: now + turnaround, consentAt: now, consentLang: dr.consentLang,
        amountCollected: dr.amountCollected ?? lines.reduce((a, l) => a + l.serviceFee + l.governmentFee, 0),
        submittedAt: now, trackToken: Math.random().toString(36).slice(2, 12),
      };
      m((d) => {
        d.seq += 1;
        d.referrals.push(r);
        for (const x of dr.docs) {
          d.docs.push({
            id: x.id, referralId: id, reqId: x.reqId, reqName: x.reqName, fileName: x.fileName, size: x.size, mime: x.mime, pages: x.pages,
            status: "uploaded", uploadedBy: meId(), uploadedAt: now, hasBlob: true,
          });
          audit(d, "doc.upload", "document", `${x.reqName} uploaded for ${id}`, x.id);
        }
        d.drafts = d.drafts.filter((x) => x.id !== draftId);
        notify(d, { admin: true }, "approval", "New referral", `${id} · ${r.customer.name} · ${lines.map((l) => l.serviceName).join(", ")}`, `/admin/referral/?id=${id}`, true);
        audit(d, "referral.submit", "referral", `${id} submitted with consent (${dr.consentLang})`, id);
      });
      return id;
    },

    /* ── referral: partner side ── */
    uploadReferralDoc(referralId: string, reqId: string, reqName: string, file: { id: string; fileName: string; size: number; mime: string; pages: number }, replacesId?: string) {
      m((d) => {
        const r = ref(d, referralId);
        if (replacesId) {
          const old = d.docs.find((x) => x.id === replacesId);
          if (old) old.status = "replaced";
        } else d.docs.filter((x) => x.referralId === referralId && x.reqId === reqId && x.status !== "replaced").forEach((x) => (x.status = "replaced"));
        d.docs.push({ id: file.id, referralId, reqId, reqName, fileName: file.fileName, size: file.size, mime: file.mime, pages: file.pages, status: "uploaded", uploadedBy: meId(), uploadedAt: Date.now(), hasBlob: true, replacesId });
        r.docRequests.filter((q) => !q.resolvedAt && (q.reqId === reqId || q.name === reqName)).forEach((q) => (q.resolvedAt = Date.now()));
        r.activity.push({ at: Date.now(), by: meId(), text: `${replacesId ? "Replaced" : "Uploaded"} ${reqName}`, kind: "partner" });
        if (r.status === "needs_action" && !r.docRequests.some((q) => !q.resolvedAt) && !d.docs.some((x) => x.referralId === referralId && x.status === "reupload")) {
          r.status = r.acceptedAt ? "in_progress" : "submitted";
          r.stageHistory.push({ at: Date.now(), status: r.status, label: "Documents re-submitted", by: meId(), customerVisible: false });
        }
        notify(d, { admin: true }, "approval", "Document uploaded", `${referralId}: ${reqName}`, `/admin/referral/?id=${referralId}`, true);
        audit(d, "doc.upload", "document", `${reqName} uploaded for ${referralId}`, file.id);
      });
    },
    sendMessage(referralId: string, side: "partner" | "admin", text: string, attachment?: { name: string; size: number }) {
      m((d) => {
        const r = ref(d, referralId);
        r.messages.push({ id: uid("m"), at: Date.now(), by: meId(), side, text, attachment });
        if (side === "partner") notify(d, { admin: true }, "partner", `Message on ${referralId}`, text, `/admin/referral/messages/?id=${referralId}`);
        else notify(d, { partnerId: r.partnerId }, "stage", `Message on ${referralId}`, text, `/partner/referral/messages/?id=${referralId}`, true);
      });
    },
    requestArchiveAccess(referralId: string, reason: string) {
      m((d) => {
        const r = ref(d, referralId);
        d.archiveRequests.unshift({ id: uid("ar"), referralId, partnerId: r.partnerId, requestedBy: meId(), reason, status: "pending", at: Date.now() });
        notify(d, { admin: true }, "approval", "Archived document access request", `${referralId}: ${reason}`, "/admin/archive/requests/", true);
        audit(d, "archive.request", "referral", `Access to archived documents requested for ${referralId}`, referralId, reason);
      });
    },
    logDocAccess(docId: string, action: "doc.view" | "doc.download", reason?: string) {
      m((d) => {
        const doc = d.docs.find((x) => x.id === docId);
        audit(d, action, "document", `${doc?.reqName ?? "Document"} ${action === "doc.view" ? "viewed" : "downloaded"} (${doc?.referralId ?? ""})`, docId, reason);
      });
    },

    /* ── referral: admin side ── */
    acceptReferral(id: string) {
      m((d) => {
        const r = ref(d, id);
        r.status = "in_progress";
        r.acceptedAt = Date.now();
        r.assignedTo ??= meId();
        r.activity.push({ at: Date.now(), by: meId(), text: "Referral accepted", kind: "admin" });
        notify(d, { partnerId: r.partnerId }, "stage", `Referral ${id} accepted`, "Your referral is being processed.", `/partner/referral/?id=${id}`);
        audit(d, "referral.accept", "referral", `${id} accepted`, id);
      });
    },
    rejectReferral(id: string, reason: string) {
      m((d) => {
        const r = ref(d, id);
        r.status = "rejected";
        r.rejectionReason = reason;
        r.stageHistory.push({ at: Date.now(), status: "rejected", label: "Rejected", note: reason, by: meId(), customerVisible: true });
        r.activity.push({ at: Date.now(), by: meId(), text: `Rejected: ${reason}`, kind: "admin" });
        notify(d, { partnerId: r.partnerId }, "stage", `Referral ${id} rejected`, reason, `/partner/referral/rejected/?id=${id}`, true);
        audit(d, "referral.reject", "referral", `${id} rejected`, id, reason);
      });
    },
    updateStage(id: string, stageIndex: number, o: { label: string; notify: boolean; note: string; complete?: boolean }) {
      m((d) => {
        const r = ref(d, id);
        const s = svcOf(d, r.lines[0].serviceId);
        const now = Date.now();
        r.acceptedAt ??= now;
        r.stageIndex = stageIndex;
        if (o.complete) {
          r.status = "completed";
          r.completedAt = now;
          r.stageIndex = s.stages.length - 1;
          r.stageHistory.push({ at: now, stageIndex: r.stageIndex, status: "completed", label: o.label || "Completed", note: o.note || undefined, by: meId(), customerVisible: true });
          r.activity.push({ at: now, by: meId(), text: `Stage updated → Completed. Commission confirmed at locked rate.`, kind: "stage" });
          if (o.note) r.activity.push({ at: now, by: meId(), text: `Note: ${o.note}`, kind: "admin", internal: true });
        } else {
          if (r.status === "submitted" || r.status === "accepted") r.status = "in_progress";
          r.stageHistory.push({ at: now, stageIndex, status: r.status, label: o.label || s.stages[stageIndex].customerLabel, note: o.note || undefined, by: meId(), customerVisible: true });
          r.activity.push({ at: now, by: meId(), text: `Stage updated → ${s.stages[stageIndex].name}`, kind: "stage" });
          if (o.note) r.activity.push({ at: now, by: meId(), text: `Note: ${o.note}`, kind: "admin", internal: true });
        }
        if (o.notify) notify(d, { partnerId: r.partnerId }, "stage", `Referral ${id} updated`, `Now at '${o.complete ? "Completed" : o.label}'`, `/partner/referral/?id=${id}`);
        audit(d, "referral.stage", "referral", `${id} → ${o.complete ? "Completed" : s.stages[stageIndex].name}`, id);
      });
    },
    requestDocuments(id: string, q: { reqId?: string; name: string; reason: string; deadline: number }) {
      m((d) => {
        const r = ref(d, id);
        r.docRequests.push({ id: uid("dr"), ...q, createdAt: Date.now(), by: meId() });
        r.status = "needs_action";
        r.activity.push({ at: Date.now(), by: meId(), text: `Requested document: ${q.name}`, kind: "admin" });
        notify(d, { partnerId: r.partnerId }, "doc_request", "Document required", `${id}: ${q.name} – ${q.reason}`, `/partner/referral/request/?id=${id}`, true);
        audit(d, "referral.doc_request", "referral", `${q.name} requested for ${id}`, id, q.reason);
      });
    },
    reviewDoc(docId: string, approve: boolean, reason = "") {
      m((d) => {
        const doc = d.docs.find((x) => x.id === docId)!;
        const r = ref(d, doc.referralId);
        doc.status = approve ? "approved" : "reupload";
        doc.reason = approve ? undefined : reason;
        r.activity.push({ at: Date.now(), by: meId(), text: approve ? `Approved ${doc.reqName}` : `Re-upload requested: ${doc.reqName} (${reason})`, kind: "admin" });
        if (!approve) {
          r.status = "needs_action";
          r.docRequests.push({ id: uid("dr"), reqId: doc.reqId, name: doc.reqName, reason, deadline: Date.now() + 3 * DAY, createdAt: Date.now(), by: meId() });
          notify(d, { partnerId: r.partnerId }, "doc_request", "Document correction needed", `${r.id}: ${doc.reqName} – ${reason}`, `/partner/referral/correction/?id=${r.id}&doc=${doc.id}`, true);
        }
        audit(d, approve ? "doc.approve" : "doc.reject", "document", `${doc.reqName} ${approve ? "approved" : "sent back"} (${r.id})`, docId, reason || undefined);
      });
    },
    assign(ids: string[], staffId: string, note = "") {
      m((d) => {
        const staff = d.users.find((u) => u.id === staffId);
        for (const id of ids) {
          const r = ref(d, id);
          r.assignedTo = staffId;
          r.activity.push({ at: Date.now(), by: meId(), text: `Assigned to ${staff?.name}${note ? ` – ${note}` : ""}`, kind: "admin", internal: true });
        }
        audit(d, "referral.assign", "referral", `${ids.join(", ")} assigned to ${staff?.name}`);
      });
    },
    setEta(id: string, at: number, reason: string) {
      m((d) => {
        const r = ref(d, id);
        r.expectedAt = at;
        r.delayReason = reason || undefined;
        r.activity.push({ at: Date.now(), by: meId(), text: `Expected completion revised to ${new Date(at).toLocaleDateString("en-IN")}${reason ? ` – ${reason}` : ""}`, kind: "admin" });
        notify(d, { partnerId: r.partnerId }, "delay", `Expected date updated for ${id}`, reason || "New expected completion date", `/partner/referral/eta/?id=${id}`);
      });
    },
    addNote(id: string, text: string) {
      m((d) => {
        ref(d, id).activity.push({ at: Date.now(), by: meId(), text: `Note: ${text}`, kind: "admin", internal: true });
      });
    },
    cancelReferral(id: string, reason: string) {
      m((d) => {
        const r = ref(d, id);
        const wasCompleted = !!r.completedAt;
        r.status = "cancelled";
        r.cancelReason = reason;
        r.cancelledAt = Date.now();
        r.activity.push({ at: Date.now(), by: meId(), text: `Cancelled: ${reason}`, kind: "admin" });
        if (wasCompleted) {
          const c = referralTotalsOf(r as Referral).commission;
          d.adjustments.push({ id: uid("adj"), partnerId: r.partnerId, referralId: id, type: "reversal", amount: c, originalCommission: c, reason, at: Date.now(), by: meId() });
        }
        notify(d, { partnerId: r.partnerId }, "stage", `Referral ${id} cancelled`, reason, `/partner/referral/?id=${id}`);
        audit(d, "referral.cancel", "referral", `${id} cancelled${wasCompleted ? " – commission reversed" : ""}`, id, reason);
      });
    },

    /* ── partners ── */
    addPartner(f: { centreName: string; ownerName: string; mobile: string; address: string; city: string; bankName: string; account: string; ifsc: string; upi: string; kyc: string[] }, draft = false) {
      const id = uid("p");
      m((d) => {
        if (d.users.some((u) => u.mobile === f.mobile)) throw new Error("Mobile number already registered");
        d.partners.push({
          id, code: `EM-${1300 + d.partners.length}`, centreName: f.centreName, area: f.address, city: f.city, address: f.address, ownerName: f.ownerName, ownerMobile: f.mobile,
          status: draft ? "needs_info" : "pending_review", statusReason: draft ? "Draft created by admin" : undefined,
          statusHistory: [{ at: Date.now(), status: draft ? "needs_info" : "pending_review", by: meId() }],
          bank: { holder: f.ownerName, bankName: f.bankName, account: f.account, ifsc: f.ifsc, upi: f.upi, verified: false },
          kyc: [{ key: "aadhaar", name: "Aadhaar Card" }, { key: "shop", name: "Shop Licence" }, { key: "pan", name: "PAN Card" }, { key: "address", name: "Address Proof" }].map((k) => ({ ...k, status: f.kyc.includes(k.key) ? "uploaded" : "pending" })),
          minSettlement: null, createdAt: Date.now(),
        });
        const userId = uid("u");
        d.users.push({ id: userId, name: f.ownerName, mobile: f.mobile, role: "partner_owner", partnerId: id, active: true, lastActiveAt: 0, joinedAt: Date.now() });
        d.prefs[userId] = defaultPrefs();
        audit(d, "partner.create", "partner", `${f.centreName} added`, id);
      });
      return id;
    },
    importPartners(rows: { centreName: string; ownerName: string; mobile: string; city: string; upi: string }[]) {
      m((d) => {
        for (const f of rows) {
          const id = uid("p");
          d.partners.push({
            id, code: `EM-${1300 + d.partners.length}`, centreName: f.centreName, area: f.city, city: f.city, address: f.city, ownerName: f.ownerName, ownerMobile: f.mobile,
            status: "pending_review", statusHistory: [{ at: Date.now(), status: "pending_review", reason: "Bulk import", by: meId() }],
            bank: { holder: f.ownerName, bankName: "", account: "", ifsc: "", upi: f.upi, verified: false },
            kyc: [{ key: "aadhaar", name: "Aadhaar Card", status: "pending" }, { key: "shop", name: "Shop Licence", status: "pending" }, { key: "pan", name: "PAN Card", status: "pending" }, { key: "address", name: "Address Proof", status: "pending" }],
            minSettlement: null, createdAt: Date.now(),
          });
          const userId = uid("u");
          d.users.push({ id: userId, name: f.ownerName, mobile: f.mobile, role: "partner_owner", partnerId: id, active: true, lastActiveAt: 0, joinedAt: Date.now() });
          d.prefs[userId] = defaultPrefs();
        }
        audit(d, "partner.import", "partner", `${rows.length} partners imported from CSV`);
      });
    },
    setPartnerStatus(id: string, status: Partner["status"], reason = "", missing?: string[]) {
      m((d) => {
        const p = d.partners.find((x) => x.id === id)!;
        p.status = status;
        p.statusReason = reason || undefined;
        p.missingInfo = missing;
        p.statusHistory.push({ at: Date.now(), status, reason: reason || undefined, by: meId() });
        const owner = d.users.find((u) => u.partnerId === id && u.role === "partner_owner");
        const msg: Record<string, string> = {
          active: "Your eMitra partner account is active.", suspended: `Your account has been suspended: ${reason}`,
          needs_info: `More information needed: ${reason}`, deactivated: "Your account has been deactivated.", pending_review: "Under review",
        };
        if (owner) notify(d, { partnerId: id }, "partner", "Account status updated", msg[status], "/access/", status !== "active");
        audit(d, `partner.${status}`, "partner", `${p.centreName} → ${status}`, id, reason || undefined);
      });
    },
    updatePartner(id: string, fn: (p: Imm<Partner>) => void, detail: string) {
      m((d) => {
        const p = d.partners.find((x) => x.id === id)!;
        fn(p);
        audit(d, "partner.update", "partner", `${p.centreName}: ${detail}`, id);
      });
    },

    /* ── services ── */
    saveService(s: Service) {
      m((d) => {
        const i = d.services.findIndex((x) => x.id === s.id);
        if (i >= 0) d.services[i] = s;
        else d.services.push(s);
        audit(d, "service.save", "service", `${s.nameEn} saved (fee ₹${s.serviceFee / 100}, govt ₹${s.govtFee / 100})`, s.id);
      });
    },
    patchService(id: string, p: Partial<Pick<Service, "stages" | "docs" | "fields" | "active">>, detail: string) {
      m((d) => {
        const s = d.services.find((x) => x.id === id)!;
        Object.assign(s, p as Partial<Service>);
        audit(d, "service.update", "service", `${s.nameEn}: ${detail}`, id);
      });
    },

    /* ── commission ── */
    setGlobalRate(rate: number) {
      m((d) => {
        const old = d.settings.defaultCommissionRate;
        d.settings.defaultCommissionRate = rate;
        audit(d, "commission.global", "settings", `Global default commission ${old}% → ${rate}%`);
      });
    },
    saveRule(r: Omit<Rule, "id" | "createdAt" | "by">) {
      m((d) => {
        d.rules.push({ ...r, id: uid("rule"), createdAt: Date.now(), by: meId() });
        const p = d.partners.find((x) => x.id === r.partnerId);
        const s = r.serviceId ? d.services.find((x) => x.id === r.serviceId)?.nameEn : "all services";
        notify(d, { partnerId: r.partnerId }, "announcement", "Commission rate updated", `${s}: ${r.rate}% from ${new Date(r.effectiveFrom).toLocaleDateString("en-IN")}`, "/partner/profile/rates/");
        audit(d, "commission.rule", "commission", `${p?.centreName} · ${s} → ${r.rate}% (from ${new Date(r.effectiveFrom).toLocaleDateString("en-IN")})`, r.partnerId);
      });
    },
    removeRule(partnerId: string, serviceId: string | null) {
      m((d) => {
        d.rules = d.rules.filter((r) => !(r.partnerId === partnerId && r.serviceId === serviceId));
        audit(d, "commission.rule_remove", "commission", `Override removed (${partnerId}, ${serviceId ?? "all services"})`, partnerId);
      });
    },

    /* ── settlements ── */
    submitPayment(partnerId: string, weekKey: string, amount: number, utr: string, hasProof: boolean, proofId?: string) {
      const id = proofId ?? uid("pay");
      m((d) => {
        d.payments.push({ id, partnerId, weekKey, amount, utr: utr.toUpperCase(), hasProof, status: "submitted", submittedAt: Date.now(), submittedBy: meId() });
        const p = d.partners.find((x) => x.id === partnerId);
        notify(d, { admin: true }, "payment", "Payment submitted", `${p?.centreName}: ₹${(amount / 100).toLocaleString("en-IN")} · UTR ${utr.toUpperCase()}`, `/admin/settlements/payment/?id=${id}`, true);
        audit(d, "payment.submit", "statement", `Payment ₹${amount / 100} for week ${weekKey} (UTR ${utr})`, partnerId);
      });
      return id;
    },
    verifyPayment(id: string) {
      m((d) => {
        const p = d.payments.find((x) => x.id === id)!;
        p.status = "verified";
        p.verifiedAt = Date.now();
        p.verifiedBy = meId();
        notify(d, { partnerId: p.partnerId }, "settlement", "Payment verified", `UTR ${p.utr} verified by admin`, `/partner/money/pay/status/?week=${p.weekKey}`);
        audit(d, "payment.verify", "statement", `Payment ${p.utr} verified`, p.partnerId);
      });
    },
    rejectPayment(id: string, reason: string) {
      m((d) => {
        const p = d.payments.find((x) => x.id === id)!;
        p.status = "rejected";
        p.reason = reason;
        p.verifiedAt = Date.now();
        p.verifiedBy = meId();
        notify(d, { partnerId: p.partnerId }, "settlement", "Payment not verified", `UTR ${p.utr}: ${reason}`, `/partner/money/pay/status/?week=${p.weekKey}`, true);
        audit(d, "payment.reject", "statement", `Payment ${p.utr} rejected`, p.partnerId, reason);
      });
    },
    settlePayment(id: string) {
      m((d) => {
        const p = d.payments.find((x) => x.id === id)!;
        if (p.status === "submitted") {
          p.verifiedAt = Date.now();
          p.verifiedBy = meId();
        }
        p.status = "settled";
        p.settledAt = Date.now();
        notify(d, { partnerId: p.partnerId }, "settlement", "Statement settled", `Week of ${p.weekKey} is settled.`, `/partner/money/pay/status/?week=${p.weekKey}`);
        audit(d, "statement.settle", "statement", `Week ${p.weekKey} settled (UTR ${p.utr})`, p.partnerId);
      });
    },
    carryForward(partnerId: string, weekKey: string, amount: number, reason: string) {
      m((d) => {
        const k = `${partnerId}|${weekKey}`;
        d.statementMeta[k] = { ...(d.statementMeta[k] ?? { reminders: [] }), carriedForward: { at: Date.now(), by: meId(), reason, amount } };
        notify(d, { partnerId }, "settlement", "Balance carried forward", `₹${(amount / 100).toLocaleString("en-IN")} moved to next week's statement`, "/partner/money/history/");
        audit(d, "statement.carry_forward", "statement", `Week ${weekKey}: ₹${amount / 100} carried forward`, partnerId, reason);
      });
    },
    addReversal(referralId: string, reason: string) {
      m((d) => {
        const r = ref(d, referralId);
        const c = referralTotalsOf(r as Referral).commission;
        d.adjustments.push({ id: uid("adj"), partnerId: r.partnerId, referralId, type: "reversal", amount: c, originalCommission: c, reason, at: Date.now(), by: meId() });
        r.status = "cancelled";
        r.cancelReason = reason;
        r.cancelledAt = Date.now();
        r.activity.push({ at: Date.now(), by: meId(), text: `Commission reversed: ${reason}`, kind: "admin" });
        notify(d, { partnerId: r.partnerId }, "settlement", "Commission reversed", `${referralId}: ₹${c / 100} will be adjusted in next statement`, "/partner/money/statement/entries/");
        audit(d, "commission.reversal", "referral", `${referralId}: ₹${c / 100} reversed`, referralId, reason);
      });
    },
    sendReminder(partnerIds: string[], channel: "whatsapp" | "sms", message: string, weekKeys: Record<string, string>) {
      m((d) => {
        for (const pid of partnerIds) {
          const k = `${pid}|${weekKeys[pid] ?? "none"}`;
          (d.statementMeta[k] ??= { reminders: [] }).reminders.push({ at: Date.now(), channel, by: meId() });
          notify(d, { partnerId: pid }, "settlement", "Payment reminder", message, "/partner/money/overdue/", true);
        }
        audit(d, "reminder.send", "statement", `${channel === "whatsapp" ? "WhatsApp" : "SMS"} reminder sent to ${partnerIds.length} partner(s)`);
      });
    },
    updateSettings(p: Partial<Settings>, detail: string) {
      m((d) => {
        Object.assign(d.settings, p);
        audit(d, "settings.change", "settings", detail);
      });
    },

    /* ── staff & sub-users ── */
    inviteUser(u: Omit<User, "id" | "lastActiveAt" | "joinedAt" | "active">) {
      const id = uid("u");
      m((d) => {
        if (d.users.some((x) => x.mobile === u.mobile)) throw new Error("This mobile number is already registered");
        d.users.push({ ...u, id, active: true, lastActiveAt: 0, joinedAt: Date.now(), subPerms: u.role === "partner_subuser" ? (u.subPerms ?? { ...DEFAULT_SUB_PERMS }) : undefined, staffPerms: u.role === "admin_staff" ? (u.staffPerms ?? PRESETS.processor) : undefined });
        d.prefs[id] = defaultPrefs();
        audit(d, "user.invite", "user", `${u.name} invited as ${u.role.replace("_", " ")}`, id);
      });
      return id;
    },
    updateUser(id: string, p: Partial<User>, detail: string) {
      m((d) => {
        const u = d.users.find((x) => x.id === id)!;
        Object.assign(u, p);
        audit(d, "user.update", "user", `${u.name}: ${detail}`, id);
      });
    },

    /* ── archive ── */
    purgeDocs(referralIds: string[], reason: string) {
      const gone = getDb().docs.filter((x) => referralIds.includes(x.referralId));
      m((d) => {
        for (const id of referralIds) {
          const r = d.referrals.find((x) => x.id === id);
          if (r) r.docsPurged = true;
        }
        d.docs = d.docs.filter((x) => !referralIds.includes(x.referralId));
        audit(d, "doc.purge", "document", `Documents deleted for ${referralIds.length} archived referral(s): ${referralIds.slice(0, 5).join(", ")}${referralIds.length > 5 ? "…" : ""}`, undefined, reason);
      });
      for (const x of gone) for (let i = 0; i < x.pages; i++) idbDel(`blob:${x.id}#${i}`).catch(() => {});
    },
    decideArchiveRequest(id: string, approve: boolean, note = "") {
      m((d) => {
        const a = d.archiveRequests.find((x) => x.id === id)!;
        a.status = approve ? "approved" : "rejected";
        a.decidedBy = meId();
        a.decidedAt = Date.now();
        a.note = note || undefined;
        notify(d, { partnerId: a.partnerId }, "doc_request", `Archive access ${approve ? "approved" : "rejected"}`, `${a.referralId}${note ? `: ${note}` : ""}`, `/partner/referral/archived/?id=${a.referralId}`);
        audit(d, `archive.${a.status}`, "referral", `Archive access ${a.status} for ${a.referralId}`, a.referralId, note || undefined);
      });
    },

    /* ── announcements ── */
    createAnnouncement(a: { title: string; message: string; audience: "all" | "active" | "overdue"; effectiveFrom: number }) {
      m((d) => {
        d.announcements.unshift({ ...a, id: uid("ann"), createdAt: Date.now(), by: meId(), seenBy: [] });
        for (const p of d.partners.filter((p) => p.status === "active")) notify(d, { partnerId: p.id }, "announcement", a.title, a.message, "/partner/notifications/");
        audit(d, "announcement.create", "announcement", a.title);
      });
    },
    markAnnouncementSeen(id: string) {
      const me = meId();
      m((d) => {
        const a = d.announcements.find((x) => x.id === id);
        if (a && !a.seenBy.includes(me)) a.seenBy.push(me);
      });
    },
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [unlocked, setUnlockedState] = useState(false);
  const dbRef = useRef<DB | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      let stored: DB | undefined;
      try {
        stored = await idbGet<DB>(DB_KEY);
      } catch {}
      const next = stored && stored.version === DB_VERSION ? stored : createSeed();
      if (!stored || stored.version !== DB_VERSION) await idbSet(DB_KEY, next).catch(() => {});
      if (!alive) return;
      dbRef.current = next;
      setDb(next);
      setSessionId(localStorage.getItem(SESSION_KEY));
      setUnlockedState(sessionStorage.getItem(UNLOCK_KEY) === "1");
    })();
    return () => {
      alive = false;
    };
  }, []);

  const mutate = useCallback((fn: (d: Mut) => void) => {
    const next = produce(dbRef.current!, fn);
    dbRef.current = next;
    setDb(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => idbSet(DB_KEY, dbRef.current).catch(() => {}), 250);
    return next;
  }, []);

  const sessionRef = useRef<string | null>(null);
  sessionRef.current = sessionId;
  const setSession = useCallback((id: string | null) => {
    if (id) localStorage.setItem(SESSION_KEY, id);
    else localStorage.removeItem(SESSION_KEY);
    sessionRef.current = id;
    setSessionId(id);
  }, []);
  const setUnlocked = useCallback((v: boolean) => {
    if (v) sessionStorage.setItem(UNLOCK_KEY, "1");
    else sessionStorage.removeItem(UNLOCK_KEY);
    setUnlockedState(v);
  }, []);

  const act = useMemo(
    () =>
      buildActions(
        mutate,
        () => dbRef.current!,
        () => dbRef.current?.users.find((u) => u.id === sessionRef.current) ?? null,
        setSession,
      ),
    [mutate, setSession],
  );

  const value = useMemo<Ctx | null>(() => {
    if (!db) return null;
    const me = db.users.find((u) => u.id === sessionId) ?? null;
    const partner = me?.partnerId ? (db.partners.find((p) => p.id === me.partnerId) ?? null) : null;
    const prefs = (me && db.prefs[me.id]) || defaultPrefs();
    return { ready: true, db, me, partner, prefs, unlocked, setUnlocked, act };
  }, [db, sessionId, unlocked, setUnlocked, act]);

  // Apply user preferences to the document (text size, language).
  useEffect(() => {
    if (!value) return;
    const html = document.documentElement;
    html.dataset.text = ["normal", "large", "xlarge"][value.prefs.textSize];
    html.dataset.lowdata = value.prefs.lowData ? "1" : "0";
  }, [value]);

  if (!value) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-navy text-white">
        <div className="text-center">
          <div className="text-3xl font-bold">eMitra</div>
          <div className="text-sm opacity-80">Referral Workspace</div>
        </div>
      </div>
    );
  }
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}

export async function loadBlob(id: string): Promise<Blob | undefined> {
  try {
    return await idbGet<Blob>(`blob:${id}`);
  } catch {
    return undefined;
  }
}

export type { DB, Draft, Doc, Stage, DocReq, InfoField };
