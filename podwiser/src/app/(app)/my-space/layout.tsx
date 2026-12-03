"use client";

import type { ReactNode } from "react";
import { BrandBar, Page } from "@/components/chrome";
import { Empty, LinkButton } from "@/components/ui";
import { useSession } from "@/lib/store";

/** My Space is for listeners; guests get a sign-up prompt instead (plan §3.1). */
export default function MySpaceLayout({ children }: { children: ReactNode }) {
  const status = useSession((s) => s.status);
  if (status === "user") return <>{children}</>;
  return (
    <Page>
      <BrandBar />
      <Empty
        icon="layout"
        title="Your knowledge, all in one place"
        action={
          <div className="flex flex-col gap-2">
            <LinkButton href="/signup" size="lg">
              Create a free account
            </LinkButton>
            <LinkButton href="/login" variant="ghost">
              Log in
            </LinkButton>
          </div>
        }
      >
        Save episodes, takeaways, notes and checklists. Build playlists and an Up Next reading list. It all works offline.
      </Empty>
    </Page>
  );
}
