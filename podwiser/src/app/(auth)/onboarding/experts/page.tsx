"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { AuthLayout } from "@/components/auth";
import { Avatar, Button } from "@/components/ui";
import { people, suggestedExpertIds } from "@/data/people";
import { useSession } from "@/lib/store";
import { cn } from "@/lib/format";

/** Step 2 of 3: follow experts (retitled from the mockup's duplicate heading). */
export default function FollowExperts() {
  const router = useRouter();
  const follows = useSession((s) => s.follows);
  const toggleFollow = useSession((s) => s.toggleFollow);
  const experts = suggestedExpertIds.map((id) => people.find((p) => p.id === id)!);
  return (
    <AuthLayout step="Step 2 of 3">
      <h1 className="mt-2 text-center text-2xl font-bold">Follow experts</h1>
      <p className="mt-1 text-center text-muted">Get their new episodes in your feed</p>
      <ul className="mt-6 space-y-2">
        {experts.map((p) => {
          const on = follows.includes(`person:${p.id}`);
          return (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
              <Avatar name={p.name} tint={p.tint} size={48} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.name}</p>
                <p className="truncate text-sm text-muted">{p.role}</p>
              </div>
              <button
                type="button"
                aria-pressed={on}
                aria-label={on ? `Unfollow ${p.name}` : `Follow ${p.name}`}
                onClick={() => toggleFollow(`person:${p.id}`)}
                className={cn("inline-flex h-9 w-9 items-center justify-center rounded-full transition", on ? "bg-brand text-white" : "bg-brand-soft text-brand")}
              >
                {on ? <Check className="h-4.5 w-4.5" strokeWidth={3} /> : <Plus className="h-4.5 w-4.5" strokeWidth={3} />}
              </button>
            </li>
          );
        })}
      </ul>
      <Button block size="lg" className="mt-8" onClick={() => router.push("/onboarding/notifications")}>
        Continue
      </Button>
      <Link href="/onboarding/notifications" className="mt-3 text-center text-sm font-semibold text-muted">
        Skip for now
      </Link>
    </AuthLayout>
  );
}
