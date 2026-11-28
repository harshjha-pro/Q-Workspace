"use client";

import { useParams } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { NotFound } from "@/components/episode";
import { Tag } from "@/components/ui";
import { people } from "@/data/people";

export default function GuestBackground() {
  const { id } = useParams<{ id: string }>();
  const p = people.find((x) => x.id === id);
  if (!p) return <NotFound what="person" />;
  return (
    <Page>
      <Header title={`About ${p.name}`} />
      <div className="space-y-6 px-5 pt-4">
        <section>
          <h2 className="text-lg font-bold">Biography</h2>
          <p className="mt-2 leading-relaxed text-muted">{p.bio}</p>
        </section>
        <section>
          <h2 className="text-lg font-bold">Career Timeline</h2>
          <ol className="relative mt-3 space-y-4 border-l-2 border-brand/25 pl-5">
            {p.timeline.map((t) => (
              <li key={t.period} className="relative">
                <span className="absolute -left-[1.67rem] top-1 h-3.5 w-3.5 rounded-full border-2 border-surface bg-brand" />
                <p className="font-bold">{t.period}</p>
                <p className="text-sm text-muted">
                  {t.title}, {t.org}
                </p>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="text-lg font-bold">Areas of Expertise</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {p.expertise.map((x) => (
              <Tag key={x}>{x}</Tag>
            ))}
          </div>
        </section>
        {p.education && (
          <section>
            <h2 className="text-lg font-bold">Education</h2>
            <div className="mt-2 flex items-center gap-3">
              <GraduationCap className="h-6 w-6 text-muted" />
              <div>
                <p className="font-semibold">{p.education.school}</p>
                <p className="text-sm text-muted">{p.education.degree}</p>
              </div>
            </div>
          </section>
        )}
        <p className="text-xs text-subtle">Each entry traces to a source listed on Verified Sources (plan §7.5).</p>
      </div>
    </Page>
  );
}
