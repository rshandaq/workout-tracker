import { addDays, change, totals, weekStreak } from '@/lib/progress'
import type { Unit, Workout } from '@/lib/workouts'
import { compact, signed } from './format'

export function Overview({ workouts, unit, today, weeks }: { workouts: Workout[]; unit: Unit; today: string; weeks: number }) {
  const start = addDays(today, -7 * weeks)
  const now = totals(workouts, unit, start, today)
  const before = totals(workouts, unit, addDays(start, -7 * weeks), start)
  const streak = weekStreak(workouts, today)
  // Compare only when the earlier period is fully covered by the log.
  const covered = workouts.some((w) => w.date <= addDays(start, -7 * weeks + 7))
  const versus = (a: number, b: number) => {
    const percent = covered ? change(a, b) : null
    return percent === null ? 'in this period' : `${percent > 0 ? '▲' : percent < 0 ? '▼' : ''} ${signed(percent)}% vs before`
  }
  const tiles = [
    { label: 'Workouts', value: String(now.workouts), note: versus(now.workouts, before.workouts) },
    { label: `Volume (${unit})`, value: compact(now.volume), note: versus(now.volume, before.volume) },
    { label: 'Streak', value: String(streak), note: streak === 1 ? 'week' : 'weeks in a row' },
  ]

  return (
    <dl className="grid grid-cols-3 gap-2">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl bg-card p-3">
          <dt className="text-xs font-semibold text-muted-foreground">{t.label}</dt>
          <dd className="text-2xl font-bold tabular-nums">{t.value}</dd>
          <dd className="text-[0.6875rem] leading-tight text-muted-foreground">{t.note}</dd>
        </div>
      ))}
    </dl>
  )
}
