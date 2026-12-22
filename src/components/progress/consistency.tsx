import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { prettyDate } from '@/lib/format'
import { addDays } from '@/lib/progress'
import { ROUTINE_STYLE } from '@/lib/routine-style'
import { ROUTINES, weekOf, type Workout } from '@/lib/workouts'
import { Panel } from './panel'

/** The first day of the month `by` months from the one containing `iso`. */
const monthStart = (iso: string, by = 0) => {
  const d = new Date(`${iso.slice(0, 7)}-01T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + by)
  return d.toISOString().slice(0, 10)
}

/** A month calendar with full-size tap targets. */
export function Consistency({ workouts, today }: { workouts: Workout[]; today: string }) {
  const [month, setMonth] = useState(monthStart(today))
  const [picked, setPicked] = useState(today)
  const on = (date: string) => workouts.filter((w) => w.date === date)
  const describe = (date: string) => `${prettyDate(date)}: ${on(date).map((w) => ROUTINES[w.routine].label).join(' + ') || 'rest'}`
  const next = monthStart(month, 1)
  const first = weekOf(month)[0]
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i)).filter((d) => d < next)
  const trained = new Set(workouts.filter((w) => w.date >= month && w.date < next).map((w) => w.date)).size
  const oldest = workouts.reduce((min, w) => (w.date < min ? w.date : min), today)

  return (
    <Panel title="Consistency" note={`${trained} ${trained === 1 ? 'day' : 'days'} trained this month. Tap a day.`}>
      <div className="flex items-center justify-between">
        <Button variant="ghost" className="size-11 rounded-full" aria-label="Previous month" disabled={month <= oldest}
          onClick={() => setMonth(monthStart(month, -1))}><ChevronLeft className="size-5" /></Button>
        <p aria-live="polite" className="font-semibold">
          {new Date(`${month}T12:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </p>
        <Button variant="ghost" className="size-11 rounded-full" aria-label="Next month" disabled={next > today}
          onClick={() => setMonth(next)}><ChevronRight className="size-5" /></Button>
      </div>
      <div className="grid grid-cols-7">
        {weekOf(today).map((d) => (
          <span key={d} aria-hidden className="pb-1 text-center text-xs font-semibold text-muted-foreground">
            {new Date(`${d}T12:00`).toLocaleDateString(undefined, { weekday: 'narrow' })}
          </span>
        ))}
        {days.map((date) => {
          if (date < month) return <span key={date} />
          const routine = on(date)[0]?.routine
          const Icon = routine && ROUTINE_STYLE[routine].icon
          return (
            <button key={date} type="button" disabled={date > today} aria-label={describe(date)} aria-pressed={picked === date}
              onClick={() => setPicked(date)} className="flex h-11 items-center justify-center disabled:opacity-35">
              <span className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold tabular-nums ${routine ? 'text-white dark:text-black' : ''} ${picked === date ? 'ring-2 ring-foreground ring-offset-2 ring-offset-card' : ''}`}
                style={routine && { background: `var(--${routine})` }}>
                {Icon ? <Icon aria-hidden className="size-4" strokeWidth={3} /> : Number(date.slice(8))}
              </span>
            </button>
          )
        })}
      </div>
      <p role="status" className="text-sm font-semibold">{describe(picked)}</p>
    </Panel>
  )
}
