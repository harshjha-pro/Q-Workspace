import Link from "next/link";
import { SCREENS } from "@/lib/screens";

export const metadata = { title: "More" };

/** Admin "More" tab: entry point to every admin module. */
export default function AdminMore() {
  const admin = SCREENS.filter((s) => s.area === "admin");
  const sections = [...new Set(admin.map((s) => s.section))];
  return (
    <main className="mx-auto max-w-md p-4">
      <h1 className="text-2xl font-semibold">More</h1>
      {sections.map((sec) => (
        <section key={sec} className="mt-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{sec}</h2>
          <ul className="mt-2 divide-y divide-line rounded-xl border border-line bg-surface">
            {admin.filter((s) => s.section === sec).map((s) => (
              <li key={s.id}>
                <Link href={s.route} className="block px-4 py-3">{s.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
