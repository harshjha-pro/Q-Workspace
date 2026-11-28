"use client";

import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/format";
import { useGuard, useSession, useUI } from "@/lib/store";

/** Follow toggle for people, channels, topics, users and collections. */
export function FollowButton({ followKey, name, size = "md", className }: { followKey: string; name: string; size?: "sm" | "md"; className?: string }) {
  const on = useSession((s) => s.follows.includes(followKey));
  const toggleFollow = useSession((s) => s.toggleFollow);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        guard(`follow ${name}`, () => {
          toggleFollow(followKey);
          toast(on ? `Unfollowed ${name}` : `Following ${name}`);
        });
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold transition",
        size === "sm" ? "h-8 px-3.5 text-sm" : "h-11 px-6",
        on ? "bg-brand-soft text-brand" : "bg-brand text-white",
        className,
      )}
    >
      {on ? <Check className="h-4 w-4" /> : size === "md" ? <Plus className="h-4 w-4" /> : null}
      {on ? "Following" : "Follow"}
    </button>
  );
}
