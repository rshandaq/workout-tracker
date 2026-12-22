import { ROUTINE_STYLE } from '@/lib/routine-style'
import type { RoutineKey } from '@/lib/workouts'

export function RoutineIcon({ routine }: { routine: RoutineKey }) {
  const { color, icon: Icon } = ROUTINE_STYLE[routine]
  return (
    <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl"
      style={{ color, background: `color-mix(in srgb, ${color} 16%, transparent)` }}>
      <Icon className="size-5" strokeWidth={2.5} />
    </span>
  )
}
