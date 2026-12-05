import { maskMobile, maskName } from "./referral";
import type { DB, Referral } from "./store/types";

/**
 * Customer tracking link (screen 34). The link carries a masked, read-only
 * snapshot so customers can open it on their own phone without logging in.
 */
export interface TrackPayload {
  id: string;
  n: string;
  m: string;
  s: string[];
  st: string;
  tl: { l: string; at?: number; d: 0 | 1 | 2 }[];
  eta: number;
  dl?: string;
  c: string;
  cp: string;
  u: number;
}

export function trackPayload(db: DB, r: Referral): TrackPayload {
  const svc = db.services.find((s) => s.id === r.lines[0].serviceId)!;
  const p = db.partners.find((x) => x.id === r.partnerId)!;
  const done = r.status === "completed" || r.status === "commission_confirmed" || r.status === "settled";
  const tl = svc.stages.map((s, i) => {
    const ev = [...r.stageHistory].reverse().find((h) => h.stageIndex === i && h.customerVisible);
    const state: 0 | 1 | 2 = done || i < r.stageIndex ? 2 : i === r.stageIndex ? 1 : 0;
    return { l: s.customerLabel, at: ev?.at, d: state };
  });
  const st = r.status === "rejected" ? "Rejected" : r.status === "cancelled" ? "Cancelled" : done ? "Completed" : r.status === "needs_action" ? "Waiting for documents" : svc.stages[r.stageIndex]?.customerLabel ?? "Received";
  return {
    id: r.id, n: maskName(r.customer.name), m: maskMobile(r.customer.mobile), s: r.lines.map((l) => l.serviceName), st, tl,
    eta: r.expectedAt, dl: r.delayReason, c: p.centreName, cp: p.ownerMobile, u: Date.now(),
  };
}

export function encodeTrack(p: TrackPayload): string {
  const json = JSON.stringify(p);
  return btoa(String.fromCharCode(...new TextEncoder().encode(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeTrack(s: string): TrackPayload | null {
  try {
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
}

export function trackUrl(db: DB, r: Referral) {
  return `${typeof location !== "undefined" ? location.origin : ""}/track/?d=${encodeTrack(trackPayload(db, r))}`;
}

export function whatsappShare(text: string, mobile?: string) {
  const to = mobile ? `91${mobile.replace(/\D/g, "").slice(-10)}` : "";
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}
