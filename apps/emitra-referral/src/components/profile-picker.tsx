"use client";

import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { useL, useLang } from "@/lib/i18n/LanguageProvider";
import { DEMO_ACCOUNTS } from "@/lib/store/seed";
import { isAdminRole } from "@/lib/store/selectors";
import type { User } from "@/lib/store/types";
import { Avatar } from "./ui";

/** Where a signed-in user lands. The area gate then handles review/suspension/app lock. */
export const homeOf = (u: User) => (isAdminRole(u) ? "/admin/" : "/partner/");

/** One-tap sign-in: tapping a profile opens that account directly (no OTP). */
export function useSignIn() {
  const { act } = useStore();
  const { lang } = useLang();
  const router = useRouter();
  return (u: User) => {
    act.login(u.id);
    act.setPrefs(u.id, { lang, notifAsked: true });
    router.replace(homeOf(u));
  };
}

export function ProfilePicker() {
  const { db } = useStore();
  const L = useL();
  const signIn = useSignIn();
  const profiles = DEMO_ACCOUNTS.map((a) => ({ a, u: db.users.find((x) => x.mobile === a.mobile) })).filter((x): x is { a: (typeof DEMO_ACCOUNTS)[number]; u: User } => !!x.u);
  return (
    <ul className="space-y-2" data-testid="profiles">
      {profiles.map(({ a, u }) => (
        <li key={u.id}>
          <button onClick={() => signIn(u)} className="card flex w-full items-center gap-3 p-3 text-left hover:border-navy active:scale-[.99]" data-testid={`profile-${a.mobile}`}>
            <Avatar name={u.name} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">{u.name}</span>
              <span className="block truncate text-xs text-muted">{L(a.label, a.label)} · {a.hint}</span>
            </span>
            <ChevronRight className="size-5 text-muted" />
          </button>
        </li>
      ))}
    </ul>
  );
}
