import { CircleAlert, CircleCheck, TrendingUp } from 'lucide-react'
import { insights } from '@/lib/progress'
import type { Unit, Workout } from '@/lib/workouts'

const ICON = { up: TrendingUp, gap: CircleAlert, even: CircleCheck }

export function Insights({ workouts, unit, today }: { workouts: Workout[]; unit: Unit; today: string }) {
  const list = insights(workouts, unit, today)
  if (!list.length) return null
  return (
    <section aria-label="Right now" className="rounded-3xl bg-card p-4">
      <ul className="space-y-3">
        {list.map(({ kind, text }) => {
          const Icon = ICON[kind]
          return (
            <li key={text} className="flex gap-3 leading-snug font-semibold">
              <Icon aria-hidden className="mt-px size-5 shrink-0 text-muted-foreground" />{text}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
