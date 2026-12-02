import { useEffect, useState, useSyncExternalStore } from 'react';
import { undoLast } from '../data/actions';
import { Icon } from './Icon';

interface ToastMsg {
  id: number;
  text: string;
  undo: boolean;
}

let msg: ToastMsg | null = null;
let seq = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());

/** Show a short calm message above the tab bar, optionally with Undo. */
export function toast(text: string, opts: { undo?: boolean } = {}) {
  msg = { id: ++seq, text, undo: !!opts.undo };
  emit();
}

export function ToastHost() {
  const m = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => msg,
  );
  const [, force] = useState(0);
  useEffect(() => {
    if (!m) return;
    const t = setTimeout(() => {
      if (msg?.id === m.id) {
        msg = null;
        emit();
        force((n) => n + 1);
      }
    }, 4500);
    return () => clearTimeout(t);
  }, [m]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[84px] z-40 mx-auto flex max-w-[640px] justify-center px-4">
      {m && (
        <div className="pointer-events-auto flex min-h-12 w-full items-center gap-3 rounded-2xl bg-ink px-4 py-2 text-[15px] text-white shadow-lg">
          <span className="flex-1">{m.text}</span>
          {m.undo && (
            <button
              type="button"
              className="flex min-h-11 items-center gap-1 font-semibold text-[#8cc4ff]"
              onClick={async () => {
                msg = null;
                emit();
                const label = await undoLast();
                if (label) toast(`Undone: ${label}`);
              }}
            >
              <Icon name="undo" size={18} /> Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
