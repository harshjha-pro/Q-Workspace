import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline" };

/** Served by the service worker when a page is not cached and the network is down. */
export default function Offline() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-8 text-center">
      <span className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-soft text-brand">
        <WifiOff className="h-10 w-10" />
      </span>
      <h1 className="mt-6 text-2xl font-bold">You&apos;re offline</h1>
      <p className="mt-2 text-muted">Saved episodes, notes and checklists in My Space still work. Anything you change will sync when you&apos;re back online.</p>
      <Link href="/my-space" className="mt-6 rounded-full bg-brand px-6 py-3 font-semibold text-white">
        Open My Space
      </Link>
    </main>
  );
}
