"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from "react";
import { ArrowLeft, Bell, Check, ChevronRight, Search, X, type LucideIcon } from "lucide-react";
import { formatINR } from "@/lib/money";
import { useStore } from "@/lib/store";
import { isPartnerRole } from "@/lib/store/selectors";

/* ── formatting ───────────────────────────────────────────────────────────── */

export const inr = (p: number) => formatINR(p);
export const inrShort = (p: number) => {
  const r = p / 100;
  if (Math.abs(r) >= 1e7) return `₹${(r / 1e7).toFixed(1)}Cr`;
  if (Math.abs(r) >= 1e5) return `₹${(r / 1e5).toFixed(1)}L`;
  if (Math.abs(r) >= 1e3) return `₹${(r / 1e3).toFixed(1)}K`;
  return formatINR(p);
};
const TZ = { timeZone: "Asia/Kolkata" } as const;
export const fmtDate = (t: number | Date) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", ...TZ });
export const fmtDay = (t: number | Date) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...TZ });
export const fmtTime = (t: number | Date) => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", ...TZ });
export const fmtDateTime = (t: number | Date) => `${fmtDay(t)}, ${fmtTime(t)}`;
export function ago(t: number) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(t);
}
export const weekRange = (start: Date, end: Date) => `${fmtDay(start)} – ${fmtDay(new Date(end.getTime() - 1))}`;
export const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

export function useParam(name: string): string | null {
  return useSearchParams().get(name);
}

/* ── toast ────────────────────────────────────────────────────────────────── */

export function toast(message: string, tone: "ok" | "error" = "ok") {
  window.dispatchEvent(new CustomEvent("emr-toast", { detail: { message, tone } }));
}

export function Toaster() {
  const [items, setItems] = useState<{ id: number; message: string; tone: string }[]>([]);
  useEffect(() => {
    const h = (e: Event) => {
      const { message, tone } = (e as CustomEvent).detail;
      const id = Date.now() + Math.random();
      // Same message again replaces the earlier copy; keep at most two on screen.
      setItems((x) => [...x.filter((i) => i.message !== message), { id, message, tone }].slice(-2));
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3200);
    };
    window.addEventListener("emr-toast", h);
    return () => window.removeEventListener("emr-toast", h);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} role="status" className={`max-w-sm rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${t.tone === "error" ? "bg-danger" : "bg-navy"}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}

/* ── layout ───────────────────────────────────────────────────────────────── */

export function AppBar({ title, back, right, sub }: { title: ReactNode; back?: boolean | string; right?: ReactNode; sub?: ReactNode }) {
  const router = useRouter();
  const { me, db } = useStore();
  const notifHref = isPartnerRole(me) ? "/partner/notifications/" : "/admin/notifications/";
  const unread = me
    ? db.notifications.filter((n) => !n.readBy.includes(me.id) && (n.to.userId === me.id || (n.to.partnerId && n.to.partnerId === me.partnerId) || (n.to.admin && !isPartnerRole(me)))).length
    : 0;
  return (
    <header className="sticky top-0 z-20 bg-navy pt-[env(safe-area-inset-top)] text-white no-print">
      <div className="mx-auto flex h-14 max-w-md items-center gap-2 px-3">
        {back ? (
          <button aria-label="Back" onClick={() => (typeof back === "string" ? router.push(back) : router.back())} className="-ml-1 rounded-full p-2 hover:bg-white/10">
            <ArrowLeft className="size-5" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] font-semibold">{title}</h1>
          {sub ? <div className="truncate text-xs text-white/75">{sub}</div> : null}
        </div>
        {right}
        {me ? (
          <Link href={notifHref} aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`} className="relative rounded-full p-2 hover:bg-white/10">
            <Bell className="size-5" />
            {unread ? <span className="absolute right-1 top-1 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] font-bold leading-4">{unread > 9 ? "9+" : unread}</span> : null}
          </Link>
        ) : null}
      </div>
    </header>
  );
}

export function Screen({ title, back, right, sub, children, footer, className = "" }: { title: ReactNode; back?: boolean | string; right?: ReactNode; sub?: ReactNode; children: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <>
      <AppBar title={title} back={back} right={right} sub={sub} />
      <main className={`mx-auto max-w-md space-y-4 px-4 py-4 ${footer ? "pb-28" : ""} ${className}`}>{children}</main>
      {footer ? (
        <div className="fixed inset-x-0 bottom-16 z-10 border-t border-line bg-white/95 px-4 py-3 backdrop-blur no-print">
          <div className="mx-auto max-w-md">{footer}</div>
        </div>
      ) : null}
    </>
  );
}

export function Card({ children, className = "", ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`card p-4 ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between pt-1">
      <h2 className="text-[15px] font-semibold text-ink">{children}</h2>
      {action}
    </div>
  );
}

const TONES = {
  blue: "bg-sky text-blue",
  green: "bg-emerald-50 text-success",
  orange: "bg-orange-50 text-warning",
  red: "bg-red-50 text-danger",
  purple: "bg-violet-50 text-purple",
  gray: "bg-slate-100 text-muted",
  navy: "bg-navy text-white",
} as const;
export type Tone = keyof typeof TONES;

export function Pill({ tone = "blue", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]} ${className}`}>{children}</span>;
}

export function IconTile({ icon: Icon, tone = "blue", size = "md" }: { icon: LucideIcon; tone?: Tone; size?: "sm" | "md" | "lg" }) {
  const s = size === "sm" ? "size-8" : size === "lg" ? "size-12" : "size-10";
  return (
    <span className={`inline-flex ${s} shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}>
      <Icon className={size === "lg" ? "size-6" : "size-5"} aria-hidden />
    </span>
  );
}

export function Stat({ icon, label, value, tone = "blue", href, sub, testId }: { icon?: LucideIcon; label: ReactNode; value: ReactNode; tone?: Tone; href?: string; sub?: ReactNode; testId?: string }) {
  const body = (
    <div className="card h-full p-3" data-testid={testId}>
      {icon ? <IconTile icon={icon} tone={tone} size="sm" /> : null}
      <div className="mt-2 text-xs text-muted">{label}</div>
      <div className="text-xl font-bold leading-tight text-ink">{value}</div>
      {sub ? <div className="mt-0.5 text-xs">{sub}</div> : null}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

type BtnVariant = "primary" | "dark" | "outline" | "danger" | "ghost" | "warn" | "danger-outline";
const BTN: Record<BtnVariant, string> = {
  primary: "bg-green text-white hover:bg-green-dark disabled:bg-slate-300",
  dark: "bg-navy text-white hover:bg-navy-2 disabled:bg-slate-300",
  outline: "border border-navy/30 bg-white text-navy hover:bg-sky disabled:opacity-50",
  danger: "bg-danger text-white hover:opacity-90 disabled:bg-slate-300",
  "danger-outline": "border border-danger/50 bg-white text-danger hover:bg-red-50",
  warn: "bg-amber-300 text-ink hover:bg-amber-400",
  ghost: "text-navy hover:bg-sky",
};
export function Btn({ variant = "primary", className = "", block, icon: Icon, children, href, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; block?: boolean; icon?: LucideIcon; href?: string }) {
  const cls = `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition ${BTN[variant]} ${block ? "w-full" : ""} ${className}`;
  if (href) {
    // Forward data-*, aria-*, title and onClick so link-buttons stay testable and accessible.
    const pass = Object.fromEntries(Object.entries(rest).filter(([k]) => k.startsWith("data-") || k.startsWith("aria-") || k === "title" || k === "onClick" || k === "id"));
    if (rest.disabled) return <span className={`${cls} pointer-events-none opacity-50`} aria-disabled {...pass}>{Icon ? <Icon className="size-4" aria-hidden /> : null}{children}</span>;
    return (
      <Link href={href} className={cls} {...pass}>
        {Icon ? <Icon className="size-4" aria-hidden /> : null}
        {children}
      </Link>
    );
  }
  return (
    <button className={cls} {...rest}>
      {Icon ? <Icon className="size-4" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function Field({ label, required, hint, error, children }: { label: ReactNode; required?: boolean; hint?: ReactNode; error?: string | null; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

const inputCls = "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-ink outline-none placeholder:text-slate-400 focus:border-blue focus:ring-2 focus:ring-blue/20 disabled:bg-slate-50";
export function Input(p: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={`${inputCls} ${p.className ?? ""}`} />;
}
export function TextArea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...p} className={`${inputCls} ${p.className ?? ""}`} />;
}
export function Select({ options, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  return (
    <select {...p} className={`${inputCls} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%235f6b80%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_0.75rem_center] bg-no-repeat pr-9 ${p.className ?? ""}`}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({ checked, onChange, label, sub, disabled, icon }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; sub?: ReactNode; disabled?: boolean; icon?: LucideIcon }) {
  return (
    <label className={`flex items-center gap-3 py-3 ${disabled ? "opacity-50" : ""}`}>
      {icon ? <IconTile icon={icon} size="sm" /> : null}
      <span className="flex-1">
        <span className="block text-[15px] text-ink">{label}</span>
        {sub ? <span className="block text-xs text-muted">{sub}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={typeof label === "string" ? label : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? "bg-green" : "bg-slate-300"}`}
      >
        <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition ${checked ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}

export function Chips<T extends string>({ options, value, onChange, className = "" }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={`no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 ${className}`} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium ${value === o.value ? "border-navy bg-navy text-white" : "border-line bg-white text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ options, value, onChange }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="no-scrollbar -mx-4 flex overflow-x-auto border-b border-line px-4" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)} className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium ${value === o.value ? "border-blue text-blue" : "border-transparent text-muted"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Row({ href, onClick, left, title, sub, right, chevron = true, testId }: { href?: string; onClick?: () => void; left?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; chevron?: boolean; testId?: string }) {
  const inner = (
    <div className="flex items-center gap-3 px-4 py-3" data-testid={testId}>
      {left}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-medium text-ink">{title}</div>
        {sub ? <div className="text-xs text-muted">{sub}</div> : null}
      </div>
      {right}
      {chevron && (href || onClick) ? <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden /> : null}
    </div>
  );
  if (href) return <Link href={href} className="block hover:bg-canvas">{inner}</Link>;
  if (onClick) return <button onClick={onClick} className="block w-full text-left hover:bg-canvas">{inner}</button>;
  return inner;
}

export function List({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card divide-y divide-line overflow-hidden p-0 ${className}`}>{children}</div>;
}

export function KV({ k, v, strong, tone }: { k: ReactNode; v: ReactNode; strong?: boolean; tone?: "green" | "red" }) {
  return (
    <div className={`flex items-center justify-between gap-3 py-1.5 text-sm ${strong ? "font-semibold" : ""}`}>
      <span className="text-muted">{k}</span>
      <span className={`text-right ${tone === "green" ? "text-success" : tone === "red" ? "text-danger" : "text-ink"}`}>{v}</span>
    </div>
  );
}

export function Empty({ icon: Icon, title, sub, action }: { icon: LucideIcon; title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      <IconTile icon={Icon} tone="gray" size="lg" />
      <div className="font-semibold">{title}</div>
      {sub ? <div className="text-sm text-muted">{sub}</div> : null}
      {action}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <div className="relative">
      <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input type="search" value={value} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${inputCls} pl-10`} />
      {value ? (
        <button aria-label="Clear" onClick={() => onChange("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted">
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

export function Progress({ value, tone = "green" }: { value: number; tone?: "green" | "blue" | "orange" }) {
  const c = tone === "green" ? "bg-green" : tone === "blue" ? "bg-blue" : "bg-warning";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${c} transition-all`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Avatar({ name, tone = "blue", size = "md" }: { name: string; tone?: Tone; size?: "md" | "lg" }) {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return <span className={`inline-flex ${size === "lg" ? "size-16 text-xl" : "size-10 text-sm"} shrink-0 items-center justify-center rounded-full font-bold ${TONES[tone]}`}>{initials}</span>;
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-start" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} className="flex flex-1 flex-col items-center gap-1 text-center">
          <div className="flex w-full items-center">
            <span className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : i <= current ? "bg-green" : "bg-line"}`} />
            <span aria-current={i === current ? "step" : undefined} className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${i < current ? "bg-green text-white" : i === current ? "bg-green text-white ring-4 ring-green/20" : "border-2 border-line bg-white text-muted"}`}>
              {i < current ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={`h-0.5 flex-1 ${i === steps.length - 1 ? "opacity-0" : i < current ? "bg-green" : "bg-line"}`} />
          </div>
          <span className={`text-[11px] ${i === current ? "font-semibold text-ink" : "text-muted"}`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

export interface TimelineItem {
  title: ReactNode;
  sub?: ReactNode;
  state: "done" | "current" | "todo" | "bad";
}
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative">
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
          {i < items.length - 1 ? <span className={`absolute left-[11px] top-6 h-[calc(100%-1rem)] w-0.5 ${it.state === "done" ? "bg-green" : "bg-line"}`} /> : null}
          <span
            className={`relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
              it.state === "done" ? "bg-green text-white" : it.state === "current" ? "border-2 border-blue bg-white" : it.state === "bad" ? "bg-danger text-white" : "border-2 border-line bg-slate-100"
            }`}
          >
            {it.state === "done" ? <Check className="size-3.5" /> : it.state === "current" ? <span className="size-2.5 rounded-full bg-blue" /> : it.state === "bad" ? <X className="size-3.5" /> : null}
          </span>
          <div>
            <div className={`text-[15px] font-semibold ${it.state === "current" ? "text-blue" : it.state === "todo" ? "text-muted" : "text-ink"}`}>{it.title}</div>
            {it.sub ? <div className="text-xs text-muted">{it.sub}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} onClick={onClose}>
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="rounded-full p-1 text-muted hover:bg-canvas">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Banner({ tone = "blue", icon: Icon, children }: { tone?: Tone; icon?: LucideIcon; children: ReactNode }) {
  return (
    <div className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm ${TONES[tone]}`}>
      {Icon ? <Icon className="mt-0.5 size-4 shrink-0" aria-hidden /> : null}
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function NoAccess({ what }: { what: string }) {
  return (
    <div className="card mx-auto mt-6 max-w-md p-6 text-center">
      <div className="text-lg font-semibold">No access</div>
      <p className="mt-1 text-sm text-muted">You do not have permission to {what}. Ask the account owner to enable it.</p>
    </div>
  );
}

export function downloadFile(name: string, content: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows: (string | number)[][]) {
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
}

/** Opens a print-ready document (user saves it as PDF). */
export function printHtml(title: string, bodyHtml: string) {
  const w = window.open("", "_blank");
  if (!w) return toast("Allow pop-ups to download the PDF", "error");
  w.document.write(`<!doctype html><html><head><title>${title}</title><style>
    body{font-family:Inter,Arial,sans-serif;color:#13203a;padding:24px} h1{color:#0b2a5b;font-size:20px;margin:0 0 4px}
    .muted{color:#5f6b80;font-size:12px} table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}
    th{background:#0b2a5b;color:#fff;text-align:left;padding:6px 8px} td{border-bottom:1px solid #e3e9f2;padding:6px 8px}
    .r{text-align:right} .total td{font-weight:700;background:#eaf2ff}</style></head><body>${bodyHtml}
    <p class="muted">Generated ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · eMitra Referral Workspace</p>
    <script>window.onload=()=>setTimeout(()=>window.print(),200)</script></body></html>`);
  w.document.close();
}

export function copyText(text: string, label = "Copied") {
  navigator.clipboard?.writeText(text).then(
    () => toast(label),
    () => toast("Could not copy", "error"),
  );
}
