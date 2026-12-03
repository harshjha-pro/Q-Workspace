"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Bell } from "lucide-react";
import { Icon } from "@/components/icon";
import { Avatar, Cover, LogoMark } from "@/components/ui";
import { cn, initials } from "@/lib/format";
import { useMe, useSession } from "@/lib/store";
import type { CoverArt, Tint } from "@/lib/types";

// Spotify-inspired building blocks for Home and Explore, in Podwiser's light theme.

/** Vivid tile colours for Browse All and topic mixes. */
export const VIVID = ["#E13300", "#1E3264", "#8D67AB", "#E8115B", "#148A08", "#BA5D07", "#509BF5", "#27856A", "#DC148C", "#0D73EC", "#477D95", "#7358FF", "#E91429", "#503750", "#AF2896", "#8C1932", "#608108", "#A56752", "#006450", "#E1118C", "#2D46B9", "#F037A5", "#1E8F6E", "#B49BC8"];

/** The profile circle used at the top of Home and Explore. */
export function MeAvatar() {
  const status = useSession((s) => s.status);
  const me = useMe();
  const name = status === "user" ? me.name : "Guest";
  return (
    <Link href="/profile" aria-label="Profile" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F59B5A] text-lg font-black text-white">
      {status === "user" ? initials(name).slice(0, 1) : "G"}
    </Link>
  );
}

export function BellLink() {
  return (
    <Link href="/notifications" aria-label="Notifications" className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-surface-3">
      <Bell className="h-[1.35rem] w-[1.35rem]" />
      <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-danger" />
    </Link>
  );
}

/** Pill chips like Spotify's All / Music / Podcasts row. */
export function FilterChips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="tablist" className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("h-9 shrink-0 rounded-full px-4 text-[0.95rem] font-semibold transition", value === o.value ? "bg-brand text-white" : "bg-surface-3 text-text")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A section with a big bold title and a horizontally scrolling row. */
export function Shelf({ title, href, children, className }: { title: ReactNode; href?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("mt-8", className)}>
      <div className="mb-3 flex items-end justify-between gap-3 px-5">
        <h2 className="text-[1.5rem] font-extrabold leading-tight tracking-tight">{title}</h2>
        {href && (
          <Link href={href} className="shrink-0 pb-1 text-sm font-bold text-muted hover:text-text">
            Show all
          </Link>
        )}
      </div>
      <div className="no-scrollbar flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-1">{children}</div>
    </section>
  );
}

/** Big square card with the title set on the art, and grey copy underneath. */
export function BigCard({ href, art, title, caption, round }: { href: string; art: CoverArt; title?: string; caption?: ReactNode; round?: boolean }) {
  return (
    <Link href={href} className="block w-[11.5rem] shrink-0 snap-start">
      <div className={cn("relative aspect-square w-full overflow-hidden shadow-sm", round ? "rounded-full" : "rounded-lg")}>
        <Cover art={art} className="absolute inset-0 h-full w-full" rounded="rounded-none" iconClass="h-[45%] w-[45%] opacity-35 -translate-y-[12%]" />
        {!round && <LogoMark className="absolute left-2.5 top-2.5 h-5 drop-shadow" />}
        {title && !round && (
          <span className="absolute inset-x-3 bottom-3 line-clamp-3 text-[1.35rem] font-black leading-[1.05] tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">{title}</span>
        )}
      </div>
      {caption && <p className={cn("mt-2 line-clamp-2 text-[0.9rem] leading-snug text-muted", round && "text-center font-semibold text-text")}>{caption}</p>}
    </Link>
  );
}

/** "Recommended Stations"-style card: solid colour, label, overlapping portraits, big name. */
export function MixCard({ href, color, label, name, people, caption }: { href: string; color: string; label: string; name: string; people: { name: string; tint: Tint }[]; caption: ReactNode }) {
  const [a, b, c] = people;
  return (
    <Link href={href} className="block w-[11.5rem] shrink-0 snap-start">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg shadow-sm" style={{ background: color }}>
        <LogoMark className="absolute left-2.5 top-2.5 h-5" />
        <span className="absolute right-3 top-3 text-[11px] font-extrabold tracking-[0.18em] text-[#0e1b33]/80">{label}</span>
        <div className="absolute left-1/2 top-[44%] flex -translate-x-1/2 -translate-y-1/2 items-center">
          {b && <Avatar name={b.name} tint={b.tint} size={58} className="-mr-4 ring-4 ring-black/5 grayscale-[30%]" />}
          {a && <Avatar name={a.name} tint={a.tint} size={84} className="z-10 ring-4 ring-white/40" />}
          {c && <Avatar name={c.name} tint={c.tint} size={58} className="-ml-4 ring-4 ring-black/5 grayscale-[30%]" />}
        </div>
        <span className="absolute inset-x-3 bottom-3 line-clamp-2 text-[1.45rem] font-black leading-[1.05] tracking-tight text-[#0e1b33]">{name}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-[0.9rem] leading-snug text-muted">{caption}</p>
    </Link>
  );
}

/** Round portrait for people shelves. */
export function PersonCircle({ href, name, sub, tint }: { href: string; name: string; sub?: string; tint: Tint }) {
  return (
    <Link href={href} className="block w-[8.5rem] shrink-0 snap-start text-center">
      <Avatar name={name} tint={tint} size={136} className="shadow-sm" />
      <p className="mt-2 truncate font-bold">{name}</p>
      {sub && <p className="truncate text-sm text-muted">{sub}</p>}
    </Link>
  );
}

/** Compact recent item for the "Jump back in" grid. */
export function RecentTile({ href, art, title }: { href: string; art: CoverArt; title: string }) {
  return (
    <Link href={href} className="flex h-14 items-center gap-2.5 overflow-hidden rounded-md bg-surface-3 pr-2 transition hover:brightness-95">
      <Cover art={art} className="h-14 w-14" rounded="rounded-none" iconClass="h-6 w-6" />
      <span className="line-clamp-2 text-[0.8rem] font-bold leading-tight">{title}</span>
    </Link>
  );
}

/** Spotify Search "Browse all" tile: colour block, title, tilted art in the corner. */
export function BrowseTile({ href, onClick, color, title, art, icon }: { href?: string; onClick?: () => void; color: string; title: string; art?: CoverArt; icon?: string }) {
  const inner = (
    <>
      <span className="relative z-10 block max-w-[75%] text-[1.05rem] font-extrabold leading-tight text-white">{title}</span>
      {art ? (
        <Cover art={art} className="absolute -bottom-2 -right-4 h-[4.6rem] w-[4.6rem] rotate-[25deg] shadow-[0_4px_14px_rgba(0,0,0,0.35)]" rounded="rounded-md" iconClass="h-8 w-8" />
      ) : (
        icon && <Icon name={icon} className="absolute -bottom-2 -right-2 h-[4.5rem] w-[4.5rem] rotate-[20deg] text-white/35" />
      )}
    </>
  );
  const cls = "relative block h-[6.25rem] overflow-hidden rounded-lg p-3 text-left transition active:scale-[0.98]";
  if (href)
    return (
      <Link href={href} className={cls} style={{ background: color }}>
        {inner}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cn(cls, "w-full")} style={{ background: color }}>
      {inner}
    </button>
  );
}
