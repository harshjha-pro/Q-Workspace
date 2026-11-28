"use client";

import { useRef, useState, type ReactNode } from "react";
import { Download, Flag, Link2, Mail, MessageCircle, Share2, X, UserPlus } from "lucide-react";
import { toPng } from "html-to-image";
import { useUI } from "@/lib/store";
import { Button, IconButton, LinkButton, LogoMark } from "@/components/ui";
import { cn } from "@/lib/format";

export function Sheet({ open, onClose, title, children, className }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; className?: string }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] mx-auto flex max-w-[480px] flex-col justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={cn("pb-safe relative max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-surface px-5 pb-6 pt-3 animate-sheet-up", className)}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border" />
        {title && (
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">{title}</h2>
            <IconButton label="Close" onClick={onClose}>
              <X />
            </IconButton>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

/** Shown when a guest taps an action that needs an account (plan §3.1, default #9). */
export function GuestGateSheet() {
  const gate = useUI((s) => s.gate);
  const close = useUI((s) => s.closeGate);
  return (
    <Sheet open={!!gate} onClose={close}>
      <div className="flex flex-col items-center px-2 pb-2 text-center">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <UserPlus className="h-8 w-8" />
        </span>
        <h2 className="mt-4 text-xl font-extrabold">Create a free account</h2>
        <p className="mt-2 text-muted">Sign up to {gate}. Everything in Podwiser is free. You can keep browsing as a guest.</p>
        <LinkButton href="/signup" block className="mt-6" onClick={close}>
          Create Account
        </LinkButton>
        <LinkButton href="/login" variant="ghost" block className="mt-2" onClick={close}>
          I already have an account
        </LinkButton>
        <button type="button" onClick={close} className="mt-2 text-sm font-semibold text-muted">
          Not now
        </button>
      </div>
    </Sheet>
  );
}

/** Share Content: native share sheet when available, plus links and a quote image. */
export function ShareSheet() {
  const share = useUI((s) => s.share);
  const close = useUI((s) => s.closeShare);
  const toast = useUI((s) => s.toast);
  const card = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  if (!share) return null;
  const url = typeof window !== "undefined" ? new URL(share.url, window.location.origin).toString() : share.url;
  const text = share.quote ? `"${share.quote}" — ${share.title}` : share.title;
  const enc = encodeURIComponent;

  const nativeShare = async () => {
    try {
      if (navigator.share) await navigator.share({ title: share.title, text, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {
      /* user cancelled */
    }
  };

  const saveImage = async () => {
    if (!card.current) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(card.current, { pixelRatio: 2, cacheBust: true });
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], "podwiser-quote.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: share.title });
      else {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = "podwiser-quote.png";
        a.click();
      }
    } catch {
      toast("Could not create the image");
    } finally {
      setBusy(false);
    }
  };

  const targets = [
    { label: "WhatsApp", href: `https://wa.me/?text=${enc(`${text} ${url}`)}`, cls: "bg-[#25d366] text-white", icon: <MessageCircle className="h-6 w-6" /> },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`, cls: "bg-[#0a66c2] text-white", icon: <span className="text-lg font-black">in</span> },
    { label: "X", href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`, cls: "bg-black text-white", icon: <span className="text-lg font-black">𝕏</span> },
    { label: "Email", href: `mailto:?subject=${enc(share.title)}&body=${enc(`${text}\n\n${url}`)}`, cls: "bg-surface-3 text-text", icon: <Mail className="h-6 w-6" /> },
  ];

  return (
    <Sheet open onClose={close} title="Share Content">
      <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy">
          <LogoMark className="h-7" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-bold">{share.title}</p>
          {share.subtitle && <p className="truncate text-sm text-muted">{share.subtitle}</p>}
        </div>
      </div>

      <p className="mt-5 mb-3 font-semibold">Share via</p>
      <div className="grid grid-cols-5 gap-2">
        {targets.map((t) => (
          <a key={t.label} href={t.href} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1.5 text-xs font-medium">
            <span className={cn("inline-flex h-12 w-12 items-center justify-center rounded-full", t.cls)}>{t.icon}</span>
            {t.label}
          </a>
        ))}
        <button type="button" onClick={nativeShare} className="flex flex-col items-center gap-1.5 text-xs font-medium">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-3">
            <Share2 className="h-6 w-6" />
          </span>
          More
        </button>
      </div>

      <Button
        variant="soft"
        block
        className="mt-5"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            toast("Link copied");
          } catch {
            toast(url);
          }
        }}
      >
        <Link2 /> Copy Link
      </Button>

      {share.quote && (
        <>
          <p className="mt-6 mb-3 font-semibold">Share a Quote</p>
          <div ref={card} className="rounded-2xl bg-gradient-to-br from-[#0b1a3a] to-[#1e6fe8] p-6 text-white">
            <p className="text-xl font-bold leading-snug">&ldquo;{share.quote}&rdquo;</p>
            <p className="mt-3 text-sm text-white/80">{share.subtitle}</p>
            <div className="mt-5 flex items-center gap-2 text-sm font-bold">
              <LogoMark className="h-5" /> Podwiser
            </div>
          </div>
          <Button block className="mt-4" onClick={saveImage} disabled={busy}>
            <Download /> {busy ? "Creating…" : "Share Image"}
          </Button>
        </>
      )}
    </Sheet>
  );
}

/** Report incorrect information / report content (plan §7.1, §7.5). */
export function ReportSheet() {
  const report = useUI((s) => s.report);
  const close = useUI((s) => s.closeReport);
  const toast = useUI((s) => s.toast);
  const [reason, setReason] = useState("");
  if (!report) return null;
  const reasons = report === "content"
    ? ["Spam or misleading", "Harassment or hate", "Inappropriate content", "Something else"]
    : ["A fact or statistic is wrong", "A quote or timestamp is wrong", "A person is described unfairly", "Something else"];
  return (
    <Sheet open onClose={close} title={report === "content" ? "Report content" : "Report incorrect information"}>
      <p className="text-sm text-muted">Our editorial team reviews every report. Thank you for helping keep Podwiser accurate.</p>
      <div className="mt-4 space-y-2">
        {reasons.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setReason(r)}
            className={cn("flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left font-medium", reason === r ? "border-brand bg-brand-softer" : "border-border")}
          >
            <span className={cn("h-4.5 w-4.5 rounded-full border-2", reason === r ? "border-brand bg-brand" : "border-border")} />
            {r}
          </button>
        ))}
      </div>
      <Button
        block
        className="mt-5"
        disabled={!reason}
        onClick={() => {
          toast("Report sent to the editorial team");
          setReason("");
          close();
        }}
      >
        <Flag /> Send report
      </Button>
    </Sheet>
  );
}

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+4rem)] left-1/2 z-[70] flex w-full max-w-[480px] -translate-x-1/2 flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div key={t.id} className="animate-fade-up rounded-full bg-[#0e1b33] px-5 py-2.5 text-sm font-semibold text-white shadow-[var(--shadow-pop)]">
          {t.text}
        </div>
      ))}
    </div>
  );
}

