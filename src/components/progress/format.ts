import type { Kind } from '@/lib/progress'
import type { Unit } from '@/lib/workouts'

export const suffix = (kind: Kind, unit: Unit) => (kind === 'weight' ? unit : kind === 'reps' ? 'reps' : 'min')
export const compact = (n: number) => new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n)
export const signed = (n: number) => `${n > 0 ? '+' : ''}${Math.round(n * 10) / 10}`
