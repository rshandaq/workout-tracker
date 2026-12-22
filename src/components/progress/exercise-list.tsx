import { ChevronRight } from 'lucide-react'
import { score, type History } from '@/lib/progress'
import { ROUTINES, type Unit } from '@/lib/workouts'
import { signed, suffix } from './format'
import { Panel } from './panel'

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return <span className="w-16" />
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 60 + 2},${22 - ((v - min) / span) * 20}`).join(' ')
  return (
    <svg aria-hidden viewBox="0 0 64 24" className="h-6 w-16">
      <polyline points={points} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

type Props = { histories: History[]; unit: Unit; after: string; onSelect: (key: string) => void }

export function ExerciseList({ histories, unit, after, onSelect }: Props) {
  const rows = histories
    .map((h) => ({ h, values: h.sessions.filter((s) => s.date > after).map((s) => score(s, h.kind)) }))
    .filter((r) => r.values.length)
    .sort((a, b) => b.values.length - a.values.length)

  return (
    <Panel title="Exercises" note="Weights show estimated one-rep max. Tap for detail.">
      {!rows.length && <p className="text-sm text-muted-foreground">Nothing logged in this period.</p>}
      <ul className="divide-y">
        {rows.map(({ h, values }) => (
          <li key={h.key}>
            <button type="button" onClick={() => onSelect(h.key)} className="flex min-h-14 w-full items-center gap-2 py-2 text-left">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: `var(--${h.routine})` }} />
              <span className="flex-1">
                <span className="block text-sm font-semibold">{h.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {ROUTINES[h.routine].label}
                  {values.length > 1 && ` · ${signed(values[values.length - 1] - values[0])} ${suffix(h.kind, unit)}`}
                </span>
              </span>
              <Sparkline values={values} color={`var(--${h.routine})`} />
              <span className="w-16 text-right text-sm font-bold tabular-nums">{values[values.length - 1]} {suffix(h.kind, unit)}</span>
              <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
