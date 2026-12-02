import { useState } from 'react';
import { getOverride, saveOverride } from '../data/actions';
import type { EngineState } from '../data/engine';
import { useOverride } from '../data/hooks';
import type { Round } from '../domain/allocate';
import { formatLong, formatShort, isISODate } from '../domain/dates';
import { moveTopic, orderFor, startDateOf, TAG_OPTIONS, withOrder } from '../domain/planOverride';
import { phaseStatus } from '../domain/status';
import type { TopicRecord } from '../domain/types';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { toast } from './Toast';

const ROUND_PHASE: Record<Round, number> = { learn: 1, r1: 2, r2: 3, r3: 4 };
const ROUND_NAME: Record<Round, string> = { learn: 'Learn', r1: 'R1', r2: 'R2', r3: 'R3' };

/** Tag chips: tap to toggle a standard tag, or add your own. Stored as your override; the seed is untouched. */
export function TagEditor({ topic }: { topic: TopicRecord }) {
  const ov = useOverride();
  const [custom, setCustom] = useState('');
  const tags = topic.tags ?? [];
  const options = [...TAG_OPTIONS, ...tags.filter((t) => !(TAG_OPTIONS as readonly string[]).includes(t))];
  const edited = !!ov?.tags?.[topic.id];

  const save = async (next: string[], label: string) => {
    const cur = await getOverride();
    await saveOverride({ ...cur, tags: { ...cur.tags, [topic.id]: next } }, label);
    toast(label, { undo: true });
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Tags">
        {options.map((t) => {
          const on = tags.includes(t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => void save(on ? tags.filter((x) => x !== t) : [...tags, t], on ? `Tag removed: ${t}` : `Tagged ${t}`)}
              className={`flex min-h-10 items-center gap-1 rounded-full border px-3.5 text-[14px] font-semibold ${
                on ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink'
              }`}
            >
              {on && <Icon name="check" size={14} strokeWidth={3} />}
              {t}
            </button>
          );
        })}
      </div>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          const t = custom.trim().replace(/\s+/g, ' ');
          if (!t || tags.includes(t)) return;
          setCustom('');
          void save([...tags, t], `Tagged ${t}`);
        }}
      >
        <input
          value={custom}
          onChange={(ev) => setCustom(ev.target.value)}
          maxLength={24}
          placeholder="Add your own tag (e.g. Important)"
          aria-label="New tag"
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-[15px]"
        />
        <button type="submit" className="min-h-11 rounded-xl bg-primary px-4 text-[15px] font-semibold text-white">
          Add
        </button>
      </form>
      {edited && (
        <button
          type="button"
          onClick={async () => {
            const cur = await getOverride();
            const { [topic.id]: _drop, ...rest } = cur.tags ?? {};
            await saveOverride({ ...cur, tags: rest }, 'Tags reset');
            toast('Tags reset to default', { undo: true });
          }}
          className="mt-1 min-h-10 text-[14px] font-semibold text-muted"
        >
          Reset to default tags
        </button>
      )}
    </div>
  );
}

/**
 * Move a topic to another date in one round. The topic is repositioned in that
 * round's order so it starts as close as possible to the chosen date; the
 * topics after it shift. Shows a before/after preview before saving.
 */
export function MoveSheet({ e, topic, round, open, onClose }: { e: EngineState; topic: TopicRecord; round: Round; open: boolean; onClose: () => void }) {
  const phase = e.seed.meta.phases.find((p) => p.id === ROUND_PHASE[round])!;
  const current = startDateOf(e.seed, phase, topic.paper, topic.id, e.off);
  const [date, setDate] = useState<string>(current ?? phase.start);

  const result = isISODate(date) ? moveTopic(e.seed, phase, topic.id, date, e.off) : null;
  const before = phaseStatus(e.seed, phase, e.progress, e.off, e.today);
  let after = null as ReturnType<typeof phaseStatus>;
  if (result) {
    const key = topic.paper === 1 ? 'paper1' : 'paper2';
    const trial = phase.id === 1
      ? { ...e.seed, order: { ...e.seed.order, learn: { ...e.seed.order.learn, [key]: result.order } } }
      : { ...e.seed, order: { ...e.seed.order, byPhase: { ...e.seed.order.byPhase, [String(phase.id)]: { ...(e.seed.order.byPhase?.[String(phase.id)] ?? e.seed.order.revise), [key]: result.order } } } };
    after = phaseStatus(trial, phase, e.progress, e.off, e.today);
  }
  const unchanged = !!result && result.order.join() === orderFor(e.seed, phase, topic.paper).join();

  const confirm = async () => {
    if (!result) return;
    const cur = await getOverride();
    await saveOverride(withOrder(cur, phase, topic.paper, result.order), `Move ${topic.id}`);
    toast(`${shortName(topic.name)}: ${ROUND_NAME[round]} now starts ${formatShort(result.startDate)}`, { undo: true });
    onClose();
  };

  return (
    <Sheet
      open={open}
      title={`Move ${ROUND_NAME[round]} to another date`}
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="min-h-12 flex-1 rounded-xl border border-line font-semibold text-ink">
            Cancel
          </button>
          <button
            type="button"
            disabled={!result || unchanged}
            onClick={() => void confirm()}
            className="min-h-12 flex-1 rounded-xl bg-primary font-semibold text-white disabled:opacity-40"
          >
            Move topic
          </button>
        </div>
      }
    >
      <p className="text-[16px] font-semibold text-ink">{topic.name}</p>
      <p className="text-[14px] text-muted">
        Phase {phase.id}: {phase.name} · now starts {current ? formatLong(current) : '—'}
      </p>

      <label className="mt-4 block">
        <span className="mb-1 block text-[15px] font-semibold text-ink">New start date</span>
        <input
          type="date"
          value={date}
          min={phase.start}
          max={phase.end}
          onChange={(ev) => setDate(ev.target.value)}
          className="h-12 w-full rounded-xl border border-line bg-white px-3 text-[16px]"
        />
      </label>

      {result && (
        <div className="mt-4 rounded-xl bg-info-bg px-4 py-3 text-[15px] text-ink">
          {unchanged ? (
            <p>The topic already starts there.</p>
          ) : (
            <>
              <p>
                Will start <b>{formatLong(result.startDate)}</b>
                {result.approximate && ' (closest possible: topics are planned whole, one after another)'}.
              </p>
              <p className="mt-1">The topics in between move to make room; nothing is skipped.</p>
              {before && after && (
                <table className="mt-2 w-full text-[14px] tabular">
                  <thead>
                    <tr className="text-left text-muted">
                      <th className="py-0.5 font-semibold" scope="col"></th>
                      <th className="py-0.5 font-semibold" scope="col">Before</th>
                      <th className="py-0.5 font-semibold" scope="col">After</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className="py-0.5 text-left font-normal">Projected finish</th>
                      <td>{formatShort(before.worst.projectedFinish)}</td>
                      <td className="font-semibold">{formatShort(after.worst.projectedFinish)}</td>
                    </tr>
                    <tr>
                      <th scope="row" className="py-0.5 text-left font-normal">Buffer</th>
                      <td>{before.buffer} days</td>
                      <td className="font-semibold">{after.buffer} days</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      )}
      <p className="mt-3 text-[13px] text-muted">
        {round === 'learn' ? 'Changes the learning order only.' : `Changes the ${ROUND_NAME[round]} order only; other rounds keep theirs.`} You can undo, or reset all moves in Settings.
      </p>
    </Sheet>
  );
}

function shortName(n: string): string {
  return n.split(/[:(]/)[0].trim();
}
