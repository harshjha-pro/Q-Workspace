import type { ReactNode } from "react";
import { TabBar } from "@/components/chrome";
import { SoundBar } from "@/components/sound";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <SoundBar />
      <TabBar />
    </>
  );
}
