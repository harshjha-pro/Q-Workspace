import { Trophy, Rocket, Lightbulb, Users, Star, Puzzle } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from './kit'

export const BADGE_STYLE: Record<string, { icon: ReactNode; bg: string; fg: string }> = {
  'Milestone Achiever': { icon: <Trophy size={26} />, bg: 'bg-amber-50', fg: 'text-amber-500' },
  'Fast Learner': { icon: <Rocket size={26} />, bg: 'bg-violet-50', fg: 'text-violet-500' },
  Innovation: { icon: <Lightbulb size={26} />, bg: 'bg-yellow-50', fg: 'text-yellow-500' },
  'Team Player': { icon: <Users size={26} />, bg: 'bg-blue-50', fg: 'text-blue-500' },
  'Client Champion': { icon: <Star size={26} />, bg: 'bg-orange-50', fg: 'text-orange-500' },
  'Problem Solver': { icon: <Puzzle size={26} />, bg: 'bg-sky-50', fg: 'text-sky-600' },
}

export function BadgeTile({ name, count, earned = true, selected, onClick }: { name: string; count?: number; earned?: boolean; selected?: boolean; onClick?: () => void }) {
  const s = BADGE_STYLE[name] ?? BADGE_STYLE['Milestone Achiever']
  return (
    <button type="button" onClick={onClick} disabled={!onClick}
      className={cx('relative flex flex-col items-center gap-2 rounded-2xl border bg-white p-3 text-center transition disabled:cursor-default', selected ? 'border-brand ring-2 ring-brand/30' : 'border-line', !earned && 'opacity-45 grayscale')}>
      <span className={cx('flex h-12 w-12 items-center justify-center rounded-2xl', s.bg, s.fg)}>{s.icon}</span>
      <span className="text-xs font-semibold leading-tight text-ink">{name}</span>
      {count ? <span className="absolute right-2 top-2 rounded-full bg-navy px-1.5 text-[10px] font-bold text-white">×{count}</span> : null}
    </button>
  )
}
