// Pure data functions: no React, no storage.

export type Unit = 'lb' | 'kg'
export type RoutineKey = 'push' | 'pull' | 'legs' | 'recovery'
export type SetEntry = { weight: number; reps: number }
/** Strength exercises have sets; recovery activities have minutes. */
export type Exercise = { name: string; sets?: SetEntry[]; minutes?: number }
export type Workout = { id: number; date: string; routine: RoutineKey; unit: Unit; exercises: Exercise[] }

// A draft holds what is typed in the inputs, so numbers stay strings until it is finished.
export type DraftSet = { weight: string; reps: string }
export type DraftExercise = { name: string; sets?: DraftSet[]; minutes?: string }
export type Draft = Omit<Workout, 'exercises'> & { exercises: DraftExercise[] }
export type Data = {
  unit: Unit
  workouts: Workout[]
  draft: Draft | null
  /** True once this device's workouts are allowed to sync to the account. */
  linked?: boolean
  /** Deletes and backup restores not yet sent to the database. */
  deleted?: number[]
  revived?: number[]
}

export const ROUTINES: Record<RoutineKey, { label: string; exercises: string[] }> = {
  push: { label: 'Push', exercises: ['Bench press', 'Overhead press', 'Incline dumbbell press', 'Lateral raise', 'Triceps pushdown'] },
  pull: { label: 'Pull', exercises: ['Deadlift', 'Pull-up', 'Barbell row', 'Lat pulldown', 'Biceps curl'] },
  legs: { label: 'Legs', exercises: ['Squat', 'Romanian deadlift', 'Leg press', 'Leg curl', 'Calf raise'] },
  recovery: { label: 'Recovery', exercises: ['Walk', 'Stretching', 'Mobility', 'Yoga', 'Easy bike'] },
}

const LB_PER_KG = 2.20462

export function convert(weight: number, from: Unit, to: Unit): number {
  if (from === to) return weight
  const value = from === 'kg' ? weight * LB_PER_KG : weight / LB_PER_KG
  return Math.round(value * 10) / 10
}

/** Keeps only filled-in sets and activities. Returns null if nothing was logged. */
export function cleanWorkout(draft: Draft): Workout | null {
  const exercises: Exercise[] = []
  for (const ex of draft.exercises) {
    if (draft.routine === 'recovery') {
      const minutes = Number(ex.minutes)
      if (minutes > 0) exercises.push({ name: ex.name, minutes })
      continue
    }
    const sets = (ex.sets ?? [])
      .filter((s) => Number(s.reps) > 0 && Number(s.weight) >= 0)
      .map((s) => ({ weight: Number(s.weight), reps: Number(s.reps) }))
    if (sets.length) exercises.push({ name: ex.name, sets })
  }
  return exercises.length ? { ...draft, exercises } : null
}

export const byDate = (a: Workout, b: Workout) => a.date.localeCompare(b.date) || a.id - b.id

/** Most recent logged entry for an exercise, or null. */
export function lastEntry(workouts: Workout[], name: string) {
  for (const w of [...workouts].sort(byDate).reverse()) {
    const ex = w.exercises.find((e) => e.name === name)
    if (ex) return { date: w.date, unit: w.unit, ...ex }
  }
  return null
}

export type Metric = 'weight' | 'reps' | 'minutes'

/** One point per workout: minutes, else heaviest weight, else (bodyweight only) total reps. */
export function trend(workouts: Workout[], name: string, unit: Unit) {
  const entries = [...workouts].sort(byDate).flatMap((w) => w.exercises.filter((ex) => ex.name === name).map((ex) => ({ w, ex })))
  let metric: Metric = 'minutes'
  if (entries.some((e) => e.ex.sets)) {
    metric = entries.some((e) => e.ex.sets?.some((s) => s.weight > 0)) ? 'weight' : 'reps'
  }
  const points: { date: string; value: number }[] = []
  for (const { w, ex } of entries) {
    let value: number | undefined
    if (metric === 'minutes') value = ex.minutes
    else if (ex.sets && metric === 'weight') value = convert(Math.max(...ex.sets.map((s) => s.weight)), w.unit, unit)
    else if (ex.sets) value = ex.sets.reduce((sum, s) => sum + s.reps, 0)
    if (value != null) points.push({ date: w.date, value })
  }
  return { metric, points }
}

/** Checks stored or imported data before it is used. */
export function isValidData(data: unknown): data is Pick<Data, 'unit' | 'workouts'> {
  const num = (n: unknown) => Number.isFinite(n) && (n as number) >= 0
  const unit = (u: unknown) => u === 'lb' || u === 'kg'
  const d = data as Data
  return !!d && unit(d.unit) && Array.isArray(d.workouts) &&
    d.workouts.every((w) => w && Number.isFinite(w.id) && /^\d{4}-\d{2}-\d{2}$/.test(w.date) &&
      Object.hasOwn(ROUTINES, w.routine) && unit(w.unit) && Array.isArray(w.exercises) &&
      w.exercises.every((e) => e && typeof e.name === 'string' &&
        (Array.isArray(e.sets) ? e.sets.every((s) => s && num(s.weight) && num(s.reps)) : num(e.minutes))))
}

/** Totals for the "workout complete" screen. */
export function summarize(workout: Workout) {
  const sets = workout.exercises.flatMap((e) => e.sets ?? [])
  return {
    exercises: workout.exercises.length,
    sets: sets.length,
    volume: Math.round(sets.reduce((sum, s) => sum + s.weight * s.reps, 0)),
    minutes: workout.exercises.reduce((sum, e) => sum + (e.minutes ?? 0), 0),
  }
}

/** The Monday-to-Sunday dates (YYYY-MM-DD) of the week containing `iso`. */
export function weekOf(iso: string): string[] {
  const day = new Date(`${iso}T00:00:00Z`)
  const monday = day.getTime() - ((day.getUTCDay() + 6) % 7) * 86_400_000
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * 86_400_000).toISOString().slice(0, 10))
}

/** Adds the backup's missing workouts, and marks them so an earlier delete does not remove them again. */
export function restore(data: Data, backup: Workout[]): Data {
  const have = new Set(data.workouts.map((w) => w.id))
  const missing = backup.filter((w) => !have.has(w.id))
  const ids = new Set(missing.map((w) => w.id))
  return {
    ...data,
    workouts: [...data.workouts, ...missing],
    deleted: (data.deleted ?? []).filter((id) => !ids.has(id)),
    revived: [...(data.revived ?? []), ...ids],
  }
}
