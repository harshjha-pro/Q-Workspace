"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, CheckCircle2, Headphones, Lightbulb, Play, User, UserPlus } from "lucide-react";
import { Button, LinkButton, Logo } from "@/components/ui";
import { useSession } from "@/lib/store";

export default function Welcome() {
  const router = useRouter();
  const continueAsGuest = useSession((s) => s.continueAsGuest);
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-surface px-6 pb-8">
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-soft" aria-hidden />
      <div className="pt-safe relative mt-8">
        <Logo size="md" />
      </div>
      <h1 className="relative mt-10 text-[2.4rem] font-extrabold leading-[1.1] tracking-tight">Welcome to Podwiser!</h1>
      <p className="relative mt-4 text-lg text-muted">Discover, understand and turn podcast ideas into action.</p>

      <div className="relative mx-auto my-8 flex h-52 w-64 items-center justify-center" aria-hidden>
        <div className="absolute inset-4 rounded-full bg-brand-soft" />
        <Headphones className="relative h-32 w-32 text-brand" strokeWidth={1.5} />
        <span className="absolute left-1/2 top-1/2 inline-flex h-11 w-11 -translate-x-1/2 -translate-y-[30%] items-center justify-center rounded-full bg-brand text-white">
          <Play className="ml-0.5 h-5 w-5 fill-current" />
        </span>
        <BookOpen className="absolute left-0 top-6 h-12 w-12 rounded-xl bg-surface p-2 text-brand shadow-[var(--shadow-card)]" />
        <Lightbulb className="absolute right-2 top-0 h-12 w-12 text-[var(--tint-amber-fg)]" />
        <CheckCircle2 className="absolute bottom-6 right-0 h-12 w-12 rounded-xl bg-brand p-2 text-white shadow-lg" />
      </div>

      <div className="relative mt-auto space-y-3">
        <LinkButton href="/signup" size="lg" block>
          <UserPlus /> Create Account
        </LinkButton>
        <Button
          variant="outline"
          size="lg"
          block
          className="border-border text-text"
          onClick={() => {
            continueAsGuest();
            router.push("/home");
          }}
        >
          <User /> Continue as Guest
        </Button>
        <Link href="/login" className="flex h-14 w-full flex-col items-center justify-center rounded-full border border-brand text-[0.95rem]">
          <span>Already have an account?</span>
          <span className="font-bold text-brand">Sign In</span>
        </Link>
      </div>
    </main>
  );
}
