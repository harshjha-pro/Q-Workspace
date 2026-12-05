"use client";

import { useEffect, useRef, useState } from "react";
import { Paperclip, Send, FileText, Info } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Referral } from "@/lib/store/types";
import { fmtTime, fmtDay, fmtSize } from "./ui";
import { useL } from "@/lib/i18n/LanguageProvider";

/** Screen 127 – Referral Message Thread (shared by partner and admin). */
export function MessageThread({ r, side }: { r: Referral; side: "partner" | "admin" }) {
  const { db, act } = useStore();
  const L = useL();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [r.messages.length]);
  const who = (id: string) => db.users.find((u) => u.id === id)?.name ?? "System";
  const send = () => {
    if (!text.trim() && !file) return;
    act.sendMessage(r.id, side, text.trim() || file!.name, file ? { name: file.name, size: file.size } : undefined);
    setText("");
    setFile(null);
  };
  return (
    <div className="flex flex-col gap-3 pb-24">
      {r.messages.length === 0 ? <p className="py-8 text-center text-sm text-muted">{L("No messages yet. Start the conversation.", "अभी कोई संदेश नहीं। बातचीत शुरू करें।")}</p> : null}
      {r.messages.map((m, i) => {
        const mine = m.side === side;
        const day = i === 0 || fmtDay(r.messages[i - 1].at) !== fmtDay(m.at);
        return (
          <div key={m.id}>
            {day ? <div className="my-1 text-center text-[11px] text-muted">{fmtDay(m.at)}</div> : null}
            <div className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${m.side === "partner" ? "bg-blue" : "bg-purple"}`}>{m.side === "partner" ? "P" : "A"}</span>
              <div className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${mine ? "bg-sky" : "bg-white"}`}>
                <div className="mb-0.5 text-[11px] text-muted">{m.side === "partner" ? L("Partner", "पार्टनर") : L("Admin", "एडमिन")} · {who(m.by)} · {fmtTime(m.at)}</div>
                {m.attachment ? <div className="mb-1 flex items-center gap-2 rounded-lg bg-white/70 p-2"><FileText className="size-5 text-blue" /><span className="flex-1 truncate">{m.attachment.name}</span><span className="text-[11px] text-muted">{fmtSize(m.attachment.size)}</span></div> : null}
                {m.attachment && m.text === m.attachment.name ? null : <div className="whitespace-pre-wrap">{m.text}</div>}
              </div>
            </div>
          </div>
        );
      })}
      <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs text-muted"><Info className="size-3.5" />{L("Messages are visible to the partner and assigned team members", "संदेश पार्टनर और नियुक्त टीम सदस्यों को दिखते हैं")}</div>
      <div ref={end} />
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="fixed inset-x-0 bottom-16 z-10 border-t border-line bg-white px-3 py-2">
        <div className="mx-auto flex max-w-md items-center gap-2">
          <label className="cursor-pointer rounded-full p-2 text-muted hover:bg-canvas" aria-label="Attach file">
            <Paperclip className="size-5" />
            <input type="file" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={file ? file.name : L("Type a message…", "संदेश लिखें…")} aria-label="Message" className="flex-1 rounded-full border border-line px-4 py-2.5 outline-none focus:border-blue" />
          <button type="submit" aria-label="Send" className="flex size-11 items-center justify-center rounded-full bg-green text-white"><Send className="size-5" /></button>
        </div>
      </form>
    </div>
  );
}
