import { Dumbbell, Footprints, HeartPulse, MoveDownLeft, MoveUpRight } from 'lucide-react'
import type { RoutineKey } from './workouts'

export const ROUTINE_STYLE: Record<RoutineKey, { color: string; icon: typeof Dumbbell; hint: string }> = {
  push: { color: 'var(--push)', icon: MoveUpRight, hint: 'Chest, shoulders, triceps' },
  pull: { color: 'var(--pull)', icon: MoveDownLeft, hint: 'Back and biceps' },
  legs: { color: 'var(--legs)', icon: Footprints, hint: 'Quads, hamstrings, calves' },
  recovery: { color: 'var(--recovery)', icon: HeartPulse, hint: 'Walk, stretch, mobility' },
}
