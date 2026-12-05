import Link from "next/link";
import { SCREENS, type Area } from "@/lib/screens";

export const metadata = { title: "Screen index" };

const AREAS: { area: Area; label: string }[] = [
  { area: "common", label: "A. Common – login & access" },
  { area: "partner", label: "B. eMitra Partner app" },
  { area: "public", label: "Public" },
  { area: "admin", label: "C. Admin app" },
];

/** Developer index of all 130 planned screens. */
export default function ScreenIndex() {
  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="text-2xl font-semibold">eMitra Referral – screens</h1>
      <p className="mt-1 text-sm text-muted">{SCREENS.length} screens planned.</p>
      {AREAS.map(({ area, label }) => (
        <section key={area} className="mt-6">
          <h2 className="text-lg font-semibold">{label}</h2>
          <ul className="mt-2 divide-y divide-line rounded-xl border border-line bg-surface">
            {SCREENS.filter((s) => s.area === area).map((s) => (
              <li key={s.id}>
                <Link href={s.route} className="flex items-baseline gap-3 px-4 py-2 hover:bg-canvas">
                  <span className="w-8 shrink-0 text-right text-xs text-muted">{s.id}</span>
                  <span className="flex-1">{s.title}</span>
                  <code className="text-xs text-muted">{s.route}</code>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
