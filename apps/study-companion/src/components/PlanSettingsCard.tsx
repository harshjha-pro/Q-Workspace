import { useMemo, useState } from 'react';
import { saveOverride } from '../data/actions';
import type { EngineState } from '../data/engine';
import { formatShort, isISODate } from '../domain/dates';
import { layoutPhases, sameSettings, scaledCapacity, settingsOf, validateSettings, type PlanSettings } from '../domain/phaseLayout';
import { applyOverride, type PlanOverride } from '../domain/planOverride';
import { phaseStatus } from '../domain/status';
import { Card } from './Chrome';
import { Icon } from './Icon';
import { toast } from './Toast';

const LABELS = ['Learn', 'Revision 1', 'Revision 2', 'Revision 3'];

function Stepper({ label, value, step, min, onChange, suffix }: { label: string; value: number; step: number; min: number; onChange: (v: number) => void; suffix?: string }) {
  return (
    <div>
      <span className="block text-[12px] font-semibold text-muted">{label}</span>
      <div className="mt-0.5 flex items-center">
        <button type="button" aria-label={`${label}: less`} onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))} className="grid h-10 w-9 place-items-center rounded-l-lg border border-line bg-white text-[18px] font-semibold">
          −
        </button>
        <input
          inputMode="decimal"
          aria-label={label}
          value={value}
          onChange={(ev) => {
            const v = Number(ev.target.value.replace(',', '.'));
            if (!Number.isNaN(v)) onChange(v);
          }}
          className="h-10 w-14 border-y border-line bg-white text-center text-[16px] font-semibold tabular"
        />
        <button type="button" aria-label={`${label}: more`} onClick={() => onChange(+(value + step).toFixed(2))} className="grid h-10 w-9 place-items-center rounded-r-lg border border-line bg-white text-[18px] font-semibold">
          +
        </button>
        {suffix && <span className="ml-1.5 text-[12px] text-muted">{suffix}</span>}
      </div>
    </div>
  );
}

/** Start date and per-phase days, buffer and daily hours, with a before/after preview. */
export function PlanSettingsCard({ e }: { e: EngineState }) {
  const current = useMemo(() => settingsOf(e.seed.meta.phases), [e.seed.meta.phases]);
  const original = useMemo(() => settingsOf(e.base.meta.phases), [e.base.meta.phases]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<PlanSettings>(current);
  const [touchedHours, setTouchedHours] = useState<Set<number>>(new Set());

  const base = e.base.meta.phases;
  const errors = validateSettings(draft, base);
  const changed = !sameSettings(draft, current);
  const nextPhases = errors.length ? null : layoutPhases(base, draft);
  const edited = !!e.override.plan && !sameSettings(current, original);

  const setPhase = (i: number, patch: Partial<PlanSettings['phases'][number]>) => {
    setDraft((d) => {
      const phases = d.phases.map((p, k) => (k === i ? { ...p, ...patch } : p));
      // When the days change, suggest daily hours that fit the same work (unless edited by hand).
      if (patch.days !== undefined && phases[i].capacity && !touchedHours.has(i)) {
        phases[i] = { ...phases[i], capacity: scaledCapacity(current.phases[i].capacity!, current.phases[i].days, patch.days) };
      }
      return { ...d, phases };
    });
  };

  const nextOverride = (plan: PlanSettings | undefined): PlanOverride => {
    const { plan: _old, ...rest } = e.override;
    return plan && !sameSettings(plan, original) ? { ...rest, plan } : rest;
  };

  const phaseNow = e.day.phase;
  const before = phaseStatus(e.seed, phaseNow, e.progress, e.off, e.today);
  let after = null as ReturnType<typeof phaseStatus>;
  if (nextPhases && changed) {
    const eff = applyOverride(e.base, nextOverride(draft));
    const p = eff.meta.phases.find((x) => x.id === phaseNow.id)!;
    after = phaseStatus(eff, p, e.progress, e.off, e.today);
  }

  const summary = `Start ${formatShort(current.start)} · ${current.phases.map((p, i) => `${LABELS[i].replace('Revision ', 'R')} ${p.days}${p.buffer ? `+${p.buffer}` : ''}`).join(' · ')}`;

  return (
    <Card className="mb-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setDraft(current);
          setTouchedHours(new Set());
        }}
        className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left"
      >
        <Icon name="calendar" size={22} className="shrink-0 text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-bold text-ink">
            Plan dates & days {edited && <span className="ml-1 rounded bg-[#f1e8fb] px-1.5 text-[12px] font-semibold text-star">edited</span>}
          </span>
          <span className="block truncate text-[12px] text-muted tabular">{summary}</span>
        </span>
        <Icon name="chevronDown" size={20} className={`text-muted transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>

      {open && (
        <div className="border-t border-line px-4 pt-3 pb-4">
          <label className="block">
            <span className="mb-1 block text-[14px] font-semibold text-ink">Start date</span>
            <input
              type="date"
              value={draft.start}
              onChange={(ev) => isISODate(ev.target.value) && setDraft({ ...draft, start: ev.target.value })}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-[16px]"
            />
          </label>

          {draft.phases.map((p, i) => {
            const np = nextPhases?.[i];
            const isFinal = !p.capacity;
            return (
              <div key={i} className="mt-3 rounded-xl bg-page p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[15px] font-bold text-ink">{LABELS[i] ?? base[i].name}</p>
                  {np && (
                    <p className="text-[12px] text-muted tabular">
                      {formatShort(np.start)} – {formatShort(np.end)}
                    </p>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                  <Stepper label={isFinal ? 'Days' : 'Study days'} value={p.days} step={1} min={isFinal ? 2 : 5} onChange={(v) => setPhase(i, { days: Math.round(v) })} />
                  <Stepper label="Buffer days" value={p.buffer} step={1} min={0} onChange={(v) => setPhase(i, { buffer: Math.round(v) })} />
                  {p.capacity && (
                    <>
                      <Stepper
                        label="Paper I h/day"
                        value={p.capacity.paper1}
                        step={0.25}
                        min={0.25}
                        onChange={(v) => {
                          setTouchedHours(new Set(touchedHours).add(i));
                          setPhase(i, { capacity: { ...p.capacity!, paper1: v } });
                        }}
                      />
                      <Stepper
                        label="Paper II h/day"
                        value={p.capacity.paper2}
                        step={0.25}
                        min={0.25}
                        onChange={(v) => {
                          setTouchedHours(new Set(touchedHours).add(i));
                          setPhase(i, { capacity: { ...p.capacity!, paper2: v } });
                        }}
                      />
                    </>
                  )}
                </div>
                {isFinal && <p className="mt-1 text-[12px] text-muted">Calendar days, Sunday included; the last day is Confidence Day.</p>}
              </div>
            );
          })}

          {errors.length > 0 && <p className="mt-3 text-[14px] font-semibold text-mark-red">{errors.join('. ')}</p>}

          {nextPhases && changed && (
            <div className="mt-3 rounded-xl bg-info-bg px-3 py-2.5 text-[14px]">
              <p className="mb-1 font-semibold text-ink">Preview</p>
              <table className="w-full tabular">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-0.5 font-semibold" scope="col">Phase</th>
                    <th className="py-0.5 font-semibold" scope="col">Before</th>
                    <th className="py-0.5 font-semibold" scope="col">After</th>
                  </tr>
                </thead>
                <tbody>
                  {e.seed.meta.phases.map((p, i) => (
                    <tr key={p.id}>
                      <th scope="row" className="py-0.5 text-left font-normal">{LABELS[i]}</th>
                      <td>
                        {formatShort(p.start)} – {formatShort(p.end)}
                      </td>
                      <td className="font-semibold">
                        {formatShort(nextPhases[i].start)} – {formatShort(nextPhases[i].end)}
                      </td>
                    </tr>
                  ))}
                  {before && after && (
                    <>
                      <tr>
                        <th scope="row" className="py-0.5 text-left font-normal">Current finish</th>
                        <td>{formatShort(before.worst.projectedFinish)}</td>
                        <td className="font-semibold">{formatShort(after.worst.projectedFinish)}</td>
                      </tr>
                      <tr>
                        <th scope="row" className="py-0.5 text-left font-normal">Buffer</th>
                        <td>{before.buffer} days</td>
                        <td className={`font-semibold ${after.buffer < before.buffer ? 'text-mark-red' : ''}`}>{after.buffer} days</td>
                      </tr>
                      <tr>
                        <th scope="row" className="py-0.5 text-left font-normal">Status</th>
                        <td>{before.status.replace('_', ' ')}</td>
                        <td className="font-semibold">{after.status.replace('_', ' ')}</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={!changed}
              onClick={() => {
                setDraft(current);
                setTouchedHours(new Set());
              }}
              className="min-h-11 flex-1 rounded-xl border border-line font-semibold text-ink disabled:opacity-40"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={!changed || errors.length > 0}
              onClick={async () => {
                await saveOverride(nextOverride(draft), 'Plan dates & days');
                toast('Plan dates & days saved', { undo: true });
                setTouchedHours(new Set());
              }}
              className="min-h-11 flex-1 rounded-xl bg-primary font-semibold text-white disabled:opacity-40"
            >
              Save
            </button>
          </div>
          {edited && (
            <button
              type="button"
              onClick={async () => {
                await saveOverride(nextOverride(undefined), 'Reset plan dates & days');
                setDraft(original);
                toast('Plan dates & days reset to the original plan', { undo: true });
              }}
              className="mt-2 min-h-11 text-[14px] font-semibold text-mark-red"
            >
              Reset dates & days to the original plan
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
