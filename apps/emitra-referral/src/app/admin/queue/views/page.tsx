"use client";

import { Inbox, FileWarning, Clock, UserCheck, UserX, Loader, CheckCircle2, XCircle, List as ListIcon } from "lucide-react";
import { useAdmin, Staff, VIEWS } from "@/components/admin";
import { IconTile, List, Row, Screen } from "@/components/ui";

const ICON = { all: ListIcon, new: Inbox, needs_docs: FileWarning, delayed: Clock, mine: UserCheck, unassigned: UserX, in_progress: Loader, completed: CheckCircle2, rejected: XCircle } as const;
const TONE = { all: "gray", new: "blue", needs_docs: "orange", delayed: "red", mine: "green", unassigned: "purple", in_progress: "blue", completed: "green", rejected: "gray" } as const;

/** Screen 61 – Saved Queue Views */
export default function Views() {
  const { db, me, L } = useAdmin();
  const now = Date.now();
  return (
    <Staff p="referrals" what="the referral queue">
      <Screen title={L("Saved Views", "सहेजे गए दृश्य")} back="/admin/queue/">
        <List>
          {VIEWS.map((v) => (
            <Row key={v.id} href={`/admin/queue/?view=${v.id}`} left={<IconTile icon={ICON[v.id]} tone={TONE[v.id]} size="sm" />} title={L(v.en, v.hi)}
              right={<span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-bold">{db.referrals.filter((r) => v.test(r, me, now)).length}</span>} testId={`view-${v.id}`} />
          ))}
        </List>
      </Screen>
    </Staff>
  );
}
