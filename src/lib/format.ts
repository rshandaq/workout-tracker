import { convert, type Exercise, type Unit } from './workouts'

export const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time

export const prettyDate = (iso: string) =>
  new Date(`${iso}T12:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function describeExercise(ex: Exercise, from: Unit, to: Unit) {
  if (!ex.sets) return `${ex.minutes} min`
  return ex.sets.map((s) => (s.weight ? `${convert(s.weight, from, to)} ${to} × ${s.reps}` : `${s.reps} reps`)).join(', ')
}
