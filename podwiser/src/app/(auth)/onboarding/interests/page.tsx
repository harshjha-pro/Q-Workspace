"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { AuthLayout } from "@/components/auth";
import { Button, IconTile } from "@/components/ui";
import { primaryTopicSlugs, getTopic } from "@/data/topics";
import { useSession } from "@/lib/store";
import { cn } from "@/lib/format";

const MAX = 3;

/** Step 1 of 3: pick topics. Separate from Check Your Email (design fix). */
export default function PickInterests() {
  const router = useRouter();
  const initial = useSession((s) => s.interests);
  const setInterests = useSession((s) => s.setInterests);
  const [picked, setPicked] = useState<string[]>(initial.slice(0, MAX));
  const toggle = (slug: string) =>
    setPicked((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : p.length >= MAX ? p : [...p, slug]));

  return (
    <AuthLayout step="Step 1 of 3">
      <h1 className="mt-2 text-center text-2xl font-bold">What are you interested in?</h1>
      <p className="mt-1 text-center text-muted">
        Pick up to {MAX} topics · {picked.length}/{MAX} selected
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {primaryTopicSlugs.map((slug) => {
          const t = getTopic(slug)!;
          const on = picked.includes(slug);
          const disabled = !on && picked.length >= MAX;
          return (
            <button
              key={slug}
              type="button"
              aria-pressed={on}
              disabled={disabled}
              onClick={() => toggle(slug)}
              className={cn(
                "relative flex items-center gap-3 rounded-2xl border-2 p-3 text-left font-semibold transition",
                on ? "border-brand bg-brand-softer" : "border-border bg-surface",
                disabled && "opacity-45",
              )}
            >
              <IconTile icon={t.icon} tint={t.tint} size="sm" />
              <span className="pr-4 text-sm leading-tight">{t.name}</span>
              {on && (
                <span className="absolute right-1.5 top-1.5 inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-brand text-white">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <Button
        block
        size="lg"
        className="mt-8"
        disabled={picked.length === 0}
        onClick={() => {
          setInterests(picked);
          router.push("/onboarding/experts");
        }}
      >
        Continue
      </Button>
    </AuthLayout>
  );
}
