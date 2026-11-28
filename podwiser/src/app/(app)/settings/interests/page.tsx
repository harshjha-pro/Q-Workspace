"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui";
import { topics } from "@/data/topics";
import { cn } from "@/lib/format";
import { useSession, useUI } from "@/lib/store";

/** Same taxonomy as Explore and onboarding (design fix). No 3-topic cap here: that limit is onboarding-only. */
export default function InterestsPreferences() {
  const router = useRouter();
  const interests = useSession((s) => s.interests);
  const setInterests = useSession((s) => s.setInterests);
  const toast = useUI((s) => s.toast);
  const [picked, setPicked] = useState(interests);
  return (
    <Page>
      <Header title="Interests & Preferences" />
      <div className="px-5 pt-4">
        <h1 className="text-xl font-bold">Select your areas of interest</h1>
        <p className="text-muted">Help us personalize your experience · {picked.length} selected</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {topics.map((t) => {
            const on = picked.includes(t.slug);
            return (
              <button
                key={t.slug}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked((p) => (on ? p.filter((x) => x !== t.slug) : [...p, t.slug]))}
                className={cn("flex items-center gap-2.5 rounded-2xl border-2 px-3 py-3 text-left text-sm font-semibold transition", on ? "border-brand bg-brand-softer text-brand" : "border-border bg-surface")}
              >
                {on ? <Check className="h-5 w-5" /> : <Icon name={t.icon} className="h-5 w-5 text-muted" />}
                <span className="leading-tight">{t.name}</span>
              </button>
            );
          })}
        </div>
        <Button
          block
          size="lg"
          className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] mt-6"
          disabled={picked.length === 0}
          onClick={() => {
            setInterests(picked);
            toast("Preferences saved");
            router.back();
          }}
        >
          Save Preferences
        </Button>
      </div>
    </Page>
  );
}
