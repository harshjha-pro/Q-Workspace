import type { ReactNode } from "react";
import { TabBar } from "@/components/chrome";
import { MiniPlayer } from "@/components/player";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <MiniPlayer />
      <TabBar />
    </>
  );
}
