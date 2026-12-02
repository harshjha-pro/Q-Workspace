import { useState } from 'react';
import { AppBar, Card, EmptyState, InfoBox, Screen, SectionTitle } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { toast } from '../components/Toast';
import { editOffReason, markOff, unmarkOff } from '../data/actions';
import { useEngine } from '../data/engine';
import { isSunday, offStudyDaysIn, testDateForSunday } from '../domain/calendar';
import { formatLong, formatShort, isISODate } from '../domain/dates';
import { phaseStatus } from '../domain/status';
import { navigate } from '../router';

export function MarkDayOffScreen() {
  const e = useEngine();
  const [date, setDate] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  if (!e) return <AppBar title="Mark Day Off" back="plan" />;
  const d = date ?? e.today;
  const already = e.off.has(d);
  const plan = e.seed.meta.phases;
  const inPlan = d >= plan[0].start && d <= plan.at(-1)!.end;

  const submit = async () => {
    if (!isISODate(d)) return;
    if (already) {
      await unmarkOff(d);
      toast(`${formatShort(d)} is a study day again`, { undo: true });
      return;
    }
    await markOff(d, reason);
    const next = new Set(e.off);
    next.add(d);
    const phase = plan.find((p) => d >= p.start && d <= p.end) ?? e.day.phase;
    const s = phaseStatus(e.seed, phase, e.progress, next, e.today);
    toast(
      isSunday(d) ? `Sunday off. Test moves to ${formatShort(testDateForSunday(d, next))}.` : `Rest day. Buffer left: ${s ? s.buffer : 0} days.`,
      { undo: true },
    );
    setReason('');
  };

  return (
    <>
      <AppBar title="Mark Day Off" back="plan" />
      <Screen>
        <div className="flex flex-col items-center pt-2 text-center">
          <span className="relative grid h-24 w-24 place-items-center rounded-3xl bg-info-bg text-primary">
            <Icon name="calendar" size={56} strokeWidth={1.6} />
            <span className="absolute -right-1 -bottom-1 grid h-9 w-9 place-items-center rounded-full border-[3px] border-page bg-mark-red text-white">
              <Icon name="x" size={18} strokeWidth={3.5} />
            </span>
          </span>
          <p className="mt-4 text-[17px] text-ink">Select the date for which you want to mark a day off</p>
        </div>

        <label className="mt-5 block">
          <span className="sr-only">Date</span>
          <span className="relative flex h-14 items-center rounded-2xl border border-line bg-white px-4">
            <Icon name="calendar" size={22} className="text-primary" />
            <span className="ml-3 flex-1 text-[17px] font-semibold text-ink">{isISODate(d) ? formatLong(d) : 'Pick a date'}</span>
            <Icon name="chevronDown" size={20} className="text-muted" />
            <input
              type="date"
              value={d}
              min={plan[0].start}
              max={plan.at(-1)!.end}
              onChange={(ev) => setDate(ev.target.value || null)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              aria-label="Date"
            />
          </span>
        </label>

        {!already && (
          <label className="mt-5 block">
            <span className="mb-2 block text-[17px] font-semibold text-ink">Reason (optional)</span>
            <input
              value={reason}
              onChange={(ev) => setReason(ev.target.value)}
              placeholder="Health issue, travel, family…"
              className="h-14 w-full rounded-2xl border border-line bg-white px-4 text-[17px] text-ink placeholder:text-muted"
            />
          </label>
        )}

        <button
          type="button"
          disabled={!inPlan}
          onClick={() => void submit()}
          className={`mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl text-[17px] font-semibold disabled:opacity-40 ${
            already ? 'border-2 border-primary bg-white text-primary' : 'bg-primary text-white active:bg-navy'
          }`}
        >
          <Icon name={already ? 'undo' : 'check'} size={20} strokeWidth={2.6} />
          {already ? 'Make it a study day again' : 'Mark Day Off'}
        </button>

        <div className="mt-5">
          <InfoBox>
            {isSunday(d)
              ? 'A Sunday off only moves the weekly test to the next free day. Study dates do not change.'
              : 'The plan will automatically adjust for this day: later dates move by one study day and the buffer goes down by one.'}
          </InfoBox>
        </div>
        <button type="button" onClick={() => navigate('settings/offdays')} className="mx-auto mt-3 flex min-h-11 items-center gap-1 text-[15px] font-semibold text-primary">
          Rest-day ledger ({e.offDays.length}) <Icon name="chevronRight" size={16} />
        </button>
      </Screen>
    </>
  );
}

export function OffDayLedgerScreen() {
  const e = useEngine();
  return (
    <>
      <AppBar title="Rest-day Ledger" back="settings" />
      <Screen>
        {e && (
          <>
            <Card className="divide-y divide-line">
              {e.seed.meta.phases.map((p) => {
                const used = offStudyDaysIn(p.start, p.end, e.off).length;
                return (
                  <div key={p.id} className="flex min-h-12 items-center justify-between px-4 text-[15px]">
                    <span className="text-ink">
                      Phase {p.id}: {p.name}
                    </span>
                    <span className={`font-semibold tabular ${used > p.offDayAllowance ? 'text-mark-red' : 'text-ink'}`}>
                      {used} of {p.offDayAllowance} used
                    </span>
                  </div>
                );
              })}
            </Card>
            <SectionTitle
              right={
                <button type="button" onClick={() => navigate('plan/off')} className="min-h-11 text-[14px] font-semibold text-primary">
                  + Add
                </button>
              }
            >
              Rest days
            </SectionTitle>
            {e.offDays.length === 0 ? (
              <EmptyState title="No rest days yet" body="Mark a day off from Today or the Plan tab; it appears here." />
            ) : (
              <Card className="divide-y divide-line">
                {e.offDays.map((o) => (
                  <LedgerRow key={o.date} date={o.date} reason={o.reason} past={o.date < e.today} />
                ))}
              </Card>
            )}
          </>
        )}
      </Screen>
    </>
  );
}

function LedgerRow({ date, reason, past }: { date: string; reason: string; past: boolean }) {
  const [text, setText] = useState(reason);
  return (
    <div className="flex items-center gap-2 px-4 py-2">
      <div className="w-24 shrink-0">
        <p className={`text-[15px] font-semibold tabular ${past ? 'text-muted' : 'text-ink'}`}>{formatShort(date)}</p>
        <p className="text-[12px] text-muted">{date.slice(0, 4)}{isSunday(date) ? ' · test moved' : ''}</p>
      </div>
      <input
        value={text}
        onChange={(ev) => setText(ev.target.value)}
        onBlur={() => text !== reason && void editOffReason(date, text)}
        placeholder="Reason"
        aria-label={`Reason for ${formatShort(date)}`}
        className="h-11 min-w-0 flex-1 rounded-xl bg-field px-3 text-[15px]"
      />
      <button
        type="button"
        aria-label={`Delete rest day ${formatShort(date)}`}
        onClick={async () => {
          await unmarkOff(date);
          toast(`${formatShort(date)} removed`, { undo: true });
        }}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-mark-red active:bg-[#fdeaea]"
      >
        <Icon name="trash" size={20} />
      </button>
    </div>
  );
}
