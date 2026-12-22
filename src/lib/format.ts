import { convert, type Exercise, type Unit } from './workouts'

export const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time

const at = (iso: string) => new Date(`${iso}T12:00`)

/** For chart axes, where space is tight. */
export const shortDate = (iso: string) => at(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

/** Adds the year when it is not this year. */
export const prettyDate = (iso: string) =>
  iso.slice(0, 4) === today().slice(0, 4)
    ? shortDate(iso)
    : at(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

export function describeExercise(ex: Exercise, from: Unit, to: Unit) {
  if (!ex.sets) return `${ex.minutes} min`
  // Identical sets in a row are grouped: "3 × 225 lb × 8".
  const groups: { text: string; count: number }[] = []
  for (const s of ex.sets) {
    const text = (s.weight ? `${convert(s.weight, from, to)} ${to} × ${s.reps}` : `${s.reps} reps`) + (s.warmup ? ' (warm-up)' : '')
    const last = groups.at(-1)
    if (last?.text === text) last.count++
    else groups.push({ text, count: 1 })
  }
  return groups.map((g) => (g.count > 1 ? `${g.count} × ${g.text}` : g.text)).join(', ')
}

export function downloadJson(name: string, value: unknown) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
  a.download = `${name}-${today()}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}
