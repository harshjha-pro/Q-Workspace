"use client";

import Link from "next/link";
import { ChevronRight, Play, Pause, Check } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/icon";
import { cn, initials } from "@/lib/format";
import type { CoverArt, Tint } from "@/lib/types";

// ---------------------------------------------------------------- Tints

export const tintClass: Record<Tint, string> = {
  blue: "bg-[var(--tint-blue-bg)] text-[var(--tint-blue-fg)]",
  green: "bg-[var(--tint-green-bg)] text-[var(--tint-green-fg)]",
  pink: "bg-[var(--tint-pink-bg)] text-[var(--tint-pink-fg)]",
  purple: "bg-[var(--tint-purple-bg)] text-[var(--tint-purple-fg)]",
  orange: "bg-[var(--tint-orange-bg)] text-[var(--tint-orange-fg)]",
  teal: "bg-[var(--tint-teal-bg)] text-[var(--tint-teal-fg)]",
  amber: "bg-[var(--tint-amber-bg)] text-[var(--tint-amber-fg)]",
};

export function IconTile({ icon, tint, size = "md", className }: { icon: string; tint: Tint; size?: "sm" | "md" | "lg"; className?: string }) {
  const s = { sm: "h-9 w-9 rounded-xl [&>svg]:h-4.5 [&>svg]:w-4.5", md: "h-12 w-12 rounded-2xl [&>svg]:h-6 [&>svg]:w-6", lg: "h-16 w-16 rounded-2xl [&>svg]:h-8 [&>svg]:w-8" }[size];
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center", s, tintClass[tint], className)}>
      <Icon name={icon} />
    </span>
  );
}

// ---------------------------------------------------------------- Cover art (generated placeholder art)

const palettes: Record<CoverArt["palette"], string> = {
  navy: "from-[#0b1a3a] via-[#15306b] to-[#1e6fe8]",
  blue: "from-[#1650b8] via-[#2b7cf0] to-[#7cc0ff]",
  purple: "from-[#2a1460] via-[#5b2fc0] to-[#b18cff]",
  teal: "from-[#073b3a] via-[#0f8f86] to-[#59d8c7]",
  orange: "from-[#6b2a06] via-[#e3761b] to-[#ffc078]",
  green: "from-[#0b3d22] via-[#15985a] to-[#7fe0a8]",
  pink: "from-[#5a0f2b] via-[#e0335a] to-[#ff9ab1]",
  sunset: "from-[#3b1a4a] via-[#d9573b] to-[#ffc46b]",
  forest: "from-[#0d2a1a] via-[#2f7a3c] to-[#a6d96a]",
  slate: "from-[#0f172a] via-[#334155] to-[#64748b]",
};

export function Cover({ art, className, label, rounded = "rounded-2xl", iconClass = "h-1/2 w-1/2", labelClass = "text-[11px]" }: { art: CoverArt; className?: string; label?: string; rounded?: string; iconClass?: string; labelClass?: string }) {
  const text = label;
  return (
    <div className={cn("relative shrink-0 overflow-hidden bg-gradient-to-br", palettes[art.palette], rounded, className)} aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.25),transparent_55%)]" />
      <div className="absolute inset-0 flex items-center justify-center text-white/90">
        <Icon name={art.icon} className={iconClass} strokeWidth={1.6} />
      </div>
      {text && (
        <div className={cn("absolute inset-x-0 top-0 p-[9%] leading-tight font-extrabold text-white drop-shadow", labelClass)}>{text}</div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Avatar

export function Avatar({ name, tint = "blue", size = 40, className }: { name: string; tint?: Tint; size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold", tintClass[tint], className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

// ---------------------------------------------------------------- Buttons

type BtnVariant = "primary" | "soft" | "outline" | "ghost" | "danger" | "white";
type BtnSize = "sm" | "md" | "lg";
const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand select-none";
const btnVariant: Record<BtnVariant, string> = {
  primary: "bg-brand text-on-brand hover:bg-brand-strong shadow-[0_6px_16px_-6px_rgba(30,111,232,0.6)]",
  soft: "bg-brand-soft text-brand hover:brightness-95",
  outline: "border border-brand text-brand bg-surface hover:bg-brand-softer",
  ghost: "text-brand hover:bg-brand-softer",
  danger: "bg-danger text-white hover:brightness-95",
  white: "bg-white text-[#0b1a3a] hover:bg-white/90",
};
const btnSize: Record<BtnSize, string> = {
  sm: "h-9 px-4 text-sm [&_svg]:h-4 [&_svg]:w-4",
  md: "h-11 px-5 text-[0.95rem] [&_svg]:h-[1.1rem] [&_svg]:w-[1.1rem]",
  lg: "h-13 px-6 text-base [&_svg]:h-5 [&_svg]:w-5",
};

export function Button({ variant = "primary", size = "md", block, className, ...p }: ComponentProps<"button"> & { variant?: BtnVariant; size?: BtnSize; block?: boolean }) {
  return <button type="button" className={cn(btnBase, btnVariant[variant], btnSize[size], block && "w-full", className)} {...p} />;
}

export function LinkButton({ variant = "primary", size = "md", block, className, ...p }: ComponentProps<typeof Link> & { variant?: BtnVariant; size?: BtnSize; block?: boolean }) {
  return <Link className={cn(btnBase, btnVariant[variant], btnSize[size], block && "w-full", className)} {...p} />;
}

export function IconButton({ label, className, tone = "plain", ...p }: ComponentProps<"button"> & { label: string; tone?: "plain" | "soft" | "onDark" }) {
  const t = { plain: "text-text hover:bg-surface-3", soft: "bg-brand-soft text-brand hover:brightness-95", onDark: "text-white hover:bg-white/10" }[tone];
  return (
    <button type="button" aria-label={label} title={label} className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition [&_svg]:h-[1.3rem] [&_svg]:w-[1.3rem]", t, className)} {...p} />
  );
}

export function PlayCircle({ playing, onClick, size = 40, tone = "brand", label = "Play" }: { playing?: boolean; onClick?: () => void; size?: number; tone?: "brand" | "white" | "soft"; label?: string }) {
  const t = { brand: "bg-brand text-white", white: "bg-white text-[#0b1a3a]", soft: "bg-brand-soft text-brand" }[tone];
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick?.();
      }}
      aria-label={playing ? "Pause" : label}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full transition active:scale-95 shadow-sm", t)}
      style={{ width: size, height: size }}
    >
      {playing ? <Pause className="h-[45%] w-[45%] fill-current" /> : <Play className="ml-[8%] h-[45%] w-[45%] fill-current" />}
    </button>
  );
}

// ---------------------------------------------------------------- Chips & tabs

export function Chip({ active, className, ...p }: ComponentProps<"button"> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition whitespace-nowrap [&_svg]:h-4 [&_svg]:w-4",
        active ? "bg-brand text-white" : "bg-surface-3 text-text hover:brightness-95",
        className,
      )}
      {...p}
    />
  );
}

export function Tag({ children, tone = "brand", className }: { children: ReactNode; tone?: "brand" | "neutral" | "success" | "warning" | "danger"; className?: string }) {
  const t = {
    brand: "bg-brand-soft text-brand",
    neutral: "bg-surface-3 text-muted",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
  }[tone];
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", t, className)}>{children}</span>;
}

export function PillTabs<T extends string>({ tabs, value, onChange, className }: { tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={cn("no-scrollbar flex gap-2 overflow-x-auto", className)}>
      {tabs.map((t) => (
        <Chip key={t.value} role="tab" aria-selected={t.value === value} active={t.value === value} onClick={() => onChange(t.value)}>
          {t.label}
        </Chip>
      ))}
    </div>
  );
}

export function UnderlineTabs<T extends string>({ tabs, value, onChange, className }: { tabs: { value: T; label: string }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={cn("no-scrollbar flex gap-6 overflow-x-auto border-b border-border", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={t.value === value}
          onClick={() => onChange(t.value)}
          className={cn(
            "relative shrink-0 pb-2.5 pt-1 text-[0.95rem] font-semibold transition",
            t.value === value ? "text-brand after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-full after:bg-brand" : "text-muted",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Layout bits

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("rounded-[var(--radius-card)] bg-surface shadow-[var(--shadow-card)]", className)} {...p} />;
}

export function SoftCard({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("rounded-[var(--radius-card)] bg-brand-softer", className)} {...p} />;
}

export function Section({ title, action, href, children, className }: { title: ReactNode; action?: string; href?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("mt-6", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {href && (
          <Link href={href} className="inline-flex items-center gap-0.5 text-sm font-semibold text-brand">
            {action ?? "See all"} <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function ListRow({
  href,
  onClick,
  icon,
  title,
  subtitle,
  right,
  chevron = true,
  danger,
  className,
}: {
  href?: string;
  onClick?: () => void;
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  chevron?: boolean;
  danger?: boolean;
  className?: string;
}) {
  const inner = (
    <>
      {icon && <span className={cn("flex shrink-0 items-center justify-center [&>svg]:h-5 [&>svg]:w-5", danger ? "text-danger" : "text-text")}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate font-medium", danger && "text-danger")}>{title}</span>
        {subtitle && <span className="mt-0.5 block text-sm text-muted">{subtitle}</span>}
      </span>
      {right}
      {chevron && <ChevronRight className="h-5 w-5 shrink-0 text-subtle" />}
    </>
  );
  const cls = cn("flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition hover:bg-surface-2", className);
  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  return (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-7 w-12 shrink-0 rounded-full transition", checked ? "bg-brand" : "bg-surface-3 ring-1 ring-border")}
    >
      <span className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all", checked ? "left-[1.4rem]" : "left-0.5")} />
    </button>
  );
}

export function Checkbox({ checked, onChange, label, round = true }: { checked: boolean; onChange: () => void; label: string; round?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onChange();
      }}
      className={cn(
        "inline-flex h-6 w-6 shrink-0 items-center justify-center border-2 transition",
        round ? "rounded-full" : "rounded-md",
        checked ? "border-brand bg-brand text-white" : "border-border bg-surface",
      )}
    >
      {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
    </button>
  );
}

export function ProgressBar({ value, className, tone = "brand" }: { value: number; className?: string; tone?: "brand" | "success" }) {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-surface-3", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all", tone === "brand" ? "bg-brand" : "bg-success")} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Field({ label, children, hint, required }: { label: string; children: ReactNode; hint?: ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted">
        {label}
        {required && <span className="text-danger"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-subtle">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-[0.95rem] text-text placeholder:text-subtle outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15";

export function Input(p: ComponentProps<"input">) {
  return <input {...p} className={cn(inputCls, p.className)} />;
}

export function Textarea(p: ComponentProps<"textarea">) {
  return <textarea {...p} className={cn(inputCls, "min-h-28 resize-none", p.className)} />;
}

const chevronBg =
  "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2220%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%238792a8%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-no-repeat";

export function Select({ className, compact, ...p }: ComponentProps<"select"> & { compact?: boolean }) {
  if (compact)
    return (
      <select
        {...p}
        className={cn(
          chevronBg,
          "h-9 rounded-full border border-border bg-surface bg-[right_0.6rem_center] pl-3.5 pr-8 text-sm font-semibold text-text outline-none focus:border-brand",
          className,
        )}
      />
    );
  return <select {...p} className={cn(inputCls, chevronBg, "bg-[right_0.9rem_center] pr-10", className)} />;
}

export function Tip({ title = "Tip", children, icon = "lightbulb" }: { title?: string; children: ReactNode; icon?: string }) {
  return (
    <SoftCard className="flex gap-3 p-4">
      <Icon name={icon} className="mt-0.5 h-6 w-6 shrink-0 text-[var(--tint-amber-fg)]" />
      <div>
        <p className="font-bold">{title}</p>
        <div className="mt-0.5 text-sm text-muted">{children}</div>
      </div>
    </SoftCard>
  );
}

export function Empty({ icon = "sparkles", title, children, action }: { icon?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <IconTile icon={icon} tint="blue" size="lg" />
      <p className="mt-4 text-lg font-bold">{title}</p>
      {children && <p className="mt-1 text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Logo({ className, size = "md", onDark }: { className?: string; size?: "sm" | "md" | "lg" | "xl"; onDark?: boolean }) {
  const s = { sm: "text-lg [&>svg]:h-6", md: "text-xl [&>svg]:h-7", lg: "text-3xl [&>svg]:h-10", xl: "text-5xl [&>svg]:h-20" }[size];
  return (
    <span className={cn("inline-flex items-center gap-2 font-extrabold tracking-tight", onDark ? "text-white" : "text-text", s, className)}>
      <LogoMark className="w-auto" />
      Podwiser
    </span>
  );
}

/** The waveform mark used across the designs. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      {[
        [4, 15, 10],
        [11, 9, 22],
        [18, 3, 34],
        [25, 9, 22],
        [32, 15, 10],
      ].map(([x, y, h], i) => (
        <rect key={i} x={x} y={y} width="4.5" height={h} rx="2.25" fill="#1e6fe8" opacity={i === 2 ? 1 : 0.9} />
      ))}
    </svg>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-border", className)} />;
}

export function IconLink({ label, className, tone = "plain", dot, ...p }: ComponentProps<typeof Link> & { label: string; tone?: "plain" | "soft" | "onDark"; dot?: boolean }) {
  const t = { plain: "text-text hover:bg-surface-3", soft: "bg-brand-soft text-brand hover:brightness-95", onDark: "text-white hover:bg-white/10" }[tone];
  return (
    <Link aria-label={label} title={label} className={cn("relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition [&_svg]:h-[1.3rem] [&_svg]:w-[1.3rem]", t, className)} {...p}>
      {p.children}
      {dot && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-bg bg-danger" />}
    </Link>
  );
}
