// Pure data functions: no React, no storage.

export type Unit = 'lb' | 'kg'
export type RoutineKey = 'push' | 'pull' | 'legs' | 'recovery'
/** Warm-up sets are kept in the log but never counted towards volume or records. */
export type SetEntry = { weight: number; reps: number; warmup?: boolean }
/** Strength exercises have sets; recovery activities have minutes. */
export type Exercise = { name: string; sets?: SetEntry[]; minutes?: number; note?: string }
export type Workout = {
  id: number
  date: string
  routine: RoutineKey
  unit: Unit
  exercises: Exercise[]
  note?: string
  /** When it was last edited (ms). The newest edit wins when devices sync. */
  updatedAt?: number
}

// A draft holds what is typed in the inputs, so numbers stay strings until it is saved.
export type DraftSet = { weight: string; reps: string; done?: boolean; warmup?: boolean }
export type DraftExercise = { name: string; sets?: DraftSet[]; minutes?: string; note?: string }
export type Draft = Omit<Workout, 'exercises'> & { exercises: DraftExercise[] }
export type Goal = { value: number; unit: Unit }
export type Data = {
  unit: Unit
  workouts: Workout[]
  draft: Draft | null
  /** Goals by exercise key (see nameKey). */
  goals?: Record<string, Goal>
  restSeconds?: number
  /** When the running rest timer ends (ms). */
  restEnd?: number
  /** True once this device's workouts are allowed to sync to the account. */
  linked?: boolean
  /** Deletes and restores not yet sent to the database. */
  deleted?: number[]
  revived?: number[]
}

export const DEFAULT_REST = 90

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

/** "Bench  Press" and "bench press" are the same exercise. */
export const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

/** Uses the spelling already in use, so a typed name does not start a second exercise. */
export function matchName(typed: string, known: string[]) {
  const key = nameKey(typed)
  return known.find((n) => nameKey(n) === key) ?? typed.trim().replace(/\s+/g, ' ')
}

export const byDate = (a: Workout, b: Workout) => a.date.localeCompare(b.date) || a.id - b.id
export const workingSets = (ex: Exercise) => (ex.sets ?? []).filter((s) => !s.warmup)

/** Most recent logged entry for an exercise, or null. */
export function lastEntry(workouts: Workout[], name: string) {
  const key = nameKey(name)
  for (const w of [...workouts].sort(byDate).reverse()) {
    const ex = w.exercises.find((e) => nameKey(e.name) === key)
    if (ex) return { date: w.date, unit: w.unit, ...ex }
  }
  return null
}

// ---------- Reading stored data ----------

const isUnit = (u: unknown): u is Unit => u === 'lb' || u === 'kg'
const isAmount = (n: unknown) => Number.isFinite(n) && (n as number) >= 0
const isOptional = (value: unknown, type: string) => value === undefined || typeof value === type

/** A real calendar date written YYYY-MM-DD, from 2000 on. */
export function isRealDate(iso: unknown): iso is string {
  if (typeof iso !== 'string' || !/^2\d{3}-\d{2}-\d{2}$/.test(iso)) return false
  const time = Date.parse(`${iso}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(iso)
}

export function isWorkout(value: unknown): value is Workout {
  const w = value as Workout
  return !!w && Number.isFinite(w.id) && isRealDate(w.date) && Object.hasOwn(ROUTINES, w.routine) && isUnit(w.unit) &&
    isOptional(w.note, 'string') && isOptional(w.updatedAt, 'number') && Array.isArray(w.exercises) &&
    w.exercises.every((e) => e && typeof e.name === 'string' && isOptional(e.note, 'string') &&
      (Array.isArray(e.sets) ? e.sets.every((s) => s && isAmount(s.weight) && isAmount(s.reps)) : isAmount(e.minutes)))
}

function isDraft(value: unknown): value is Draft {
  const d = value as Draft
  return !!d && Number.isFinite(d.id) && typeof d.date === 'string' && Object.hasOwn(ROUTINES, d.routine) && isUnit(d.unit) &&
    isOptional(d.note, 'string') && Array.isArray(d.exercises) &&
    d.exercises.every((e) => e && typeof e.name === 'string' && isOptional(e.note, 'string') &&
      (Array.isArray(e.sets) ? e.sets.every((s) => s && typeof s.weight === 'string' && typeof s.reps === 'string')
        : typeof e.minutes === 'string'))
}

/** Keeps everything readable and hands back what is not, so one bad entry never costs the rest. */
export function salvage(raw: unknown): { data: Data; bad: unknown[] } {
  const saved = (raw && typeof raw === 'object' ? raw : {}) as Partial<Data>
  const all: unknown[] = Array.isArray(saved.workouts) ? saved.workouts : []
  const bad = all.filter((w) => !isWorkout(w))
  if (saved.draft && !isDraft(saved.draft)) bad.push(saved.draft)
  const ids = (list: unknown) => (Array.isArray(list) ? list.filter((n): n is number => Number.isFinite(n)) : undefined)
  const goals = saved.goals && typeof saved.goals === 'object'
    ? Object.fromEntries(Object.entries(saved.goals).filter(([, g]) => g && isAmount(g.value) && isUnit(g.unit)))
    : undefined
  return {
    bad,
    data: {
      unit: isUnit(saved.unit) ? saved.unit : 'lb',
      workouts: all.filter(isWorkout),
      draft: isDraft(saved.draft) ? saved.draft : null,
      goals,
      restSeconds: isAmount(saved.restSeconds) ? saved.restSeconds : undefined,
      restEnd: isAmount(saved.restEnd) ? saved.restEnd : undefined,
      linked: saved.linked === true ? true : undefined,
      deleted: ids(saved.deleted),
      revived: ids(saved.revived),
    },
  }
}

// ---------- Drafts ----------

const text = (n: number) => (n ? String(n) : '')

/** A new workout, filled in from the last one of the same routine. Nothing is ticked yet. */
export function startDraft(workouts: Workout[], routine: RoutineKey, unit: Unit, date: string, id: number): Draft {
  const last = workouts.filter((w) => w.routine === routine).sort(byDate).at(-1)
  return {
    id, date, routine, unit,
    exercises: (last?.exercises ?? []).map((ex) => ex.sets
      ? { name: ex.name, sets: ex.sets.map((s) => ({ weight: text(convert(s.weight, last!.unit, unit)), reps: text(s.reps), warmup: s.warmup })) }
      : { name: ex.name, minutes: '' }),
  }
}

/** A saved workout opened for editing. */
export function editDraft(w: Workout): Draft {
  return {
    ...w,
    exercises: w.exercises.map((ex) => ({
      name: ex.name,
      note: ex.note,
      ...(ex.sets
        ? { sets: ex.sets.map((s) => ({ weight: String(s.weight), reps: String(s.reps), warmup: s.warmup, done: true })) }
        : { minutes: String(ex.minutes ?? 0) }),
    })),
  }
}

const amount = (value: string | undefined) => {
  const n = Number(value)
  return value?.trim() && Number.isFinite(n) && n >= 0 ? n : 0
}

/** The workout to save, without empty sets. Null if there is nothing in it. */
export function cleanWorkout(draft: Draft, tickedOnly = false): Workout | null {
  const exercises: Exercise[] = []
  for (const ex of draft.exercises) {
    const note = ex.note?.trim() ? { note: ex.note.trim() } : {}
    if (!ex.sets) {
      const minutes = amount(ex.minutes)
      if (minutes > 0) exercises.push({ name: ex.name, minutes, ...note })
      continue
    }
    const sets = ex.sets
      .map((s) => ({ s, weight: amount(s.weight), reps: Math.round(amount(s.reps)) }))
      .filter(({ s, reps }) => reps > 0 && (!tickedOnly || s.done))
      .map(({ s, weight, reps }) => ({ weight, reps, ...(s.warmup ? { warmup: true } : {}) }))
    if (sets.length) exercises.push({ name: ex.name, sets, ...note })
  }
  if (!exercises.length) return null
  const { id, date, routine, unit } = draft
  return { id, date, routine, unit, exercises, ...(draft.note?.trim() ? { note: draft.note.trim() } : {}) }
}

/** How far along an exercise is. Sets without reps are not counted yet. */
export function exerciseProgress(ex: DraftExercise) {
  if (!ex.sets) return { done: 0, total: 0, complete: amount(ex.minutes) > 0 }
  const filled = ex.sets.filter((s) => amount(s.reps) > 0)
  const done = filled.filter((s) => s.done).length
  return { done, total: filled.length, complete: done > 0 && done === filled.length }
}

/** Ticks every set that has reps. */
export const completeExercise = (ex: DraftExercise): DraftExercise =>
  ex.sets ? { ...ex, sets: ex.sets.map((s) => (amount(s.reps) > 0 ? { ...s, done: true } : s)) } : ex

/** The next unfinished exercise after `from`, going back round to earlier ones. Null when all are finished. */
export function nextExercise(exercises: DraftExercise[], from = -1): DraftExercise | null {
  const order = [...exercises.slice(from + 1), ...exercises.slice(0, Math.max(0, from))]
  return order.find((ex) => !exerciseProgress(ex).complete) ?? null
}

const BODYWEIGHT = /pull-?\s?up|chin-?\s?up|push-?\s?up|press-?\s?up|sit-?\s?up|\bdips?\b|plank|crunch|burpee|leg raise|bodyweight/i

/** What to stop for, and what to ask about, before saving. */
export function checkDraft(draft: Draft, workouts: Workout[], today: string) {
  const warnings: string[] = []
  let ticked = 0
  let unticked = 0
  const others = workouts.filter((w) => w.id !== draft.id)

  for (const ex of draft.exercises) {
    if (!ex.sets) {
      if (amount(ex.minutes) > 600) warnings.push(`${ex.name}: ${ex.minutes} minutes is over 10 hours.`)
      continue
    }
    const key = nameKey(ex.name)
    const earlier = others.flatMap((w) => w.exercises.filter((e) => nameKey(e.name) === key)
      .flatMap((e) => (e.sets ?? []).map((s) => convert(s.weight, w.unit, draft.unit))))
    const best = Math.max(0, ...earlier)
    const usesWeight = earlier.length ? best > 0 : !BODYWEIGHT.test(ex.name)
    const limit = best > 0 ? best * 1.5 : convert(1000, 'lb', draft.unit)

    ex.sets.forEach((s, i) => {
      const weight = amount(s.weight)
      const reps = amount(s.reps)
      const where = `${ex.name}, set ${i + 1}`
      if (!reps) {
        if (weight && !s.warmup) warnings.push(`${where} has no reps, so it won't be saved.`)
        return
      }
      if (s.done) ticked++
      else unticked++
      if (usesWeight && !s.weight.trim()) warnings.push(`${where} has no weight. It will count as bodyweight.`)
      if (weight > limit) warnings.push(`${where}: ${weight} ${draft.unit} is far above ${best ? `your best of ${best}` : 'what is likely'}.`)
      if (reps > 100) warnings.push(`${where}: ${reps} reps is unusually high.`)
    })
  }

  const blocking = !isRealDate(draft.date) ? 'Choose a valid date.'
    : draft.date > today ? 'The date is in the future.'
      : !cleanWorkout(draft) ? (draft.routine === 'recovery' ? 'Enter minutes for at least one activity.' : 'Enter reps for at least one set.')
        : null
  return { blocking, warnings, ticked, unticked }
}

/** Jumps used by the + and − buttons and by suggestions. */
export const weightStep = (unit: Unit) => (unit === 'kg' ? 2.5 : 5)

/**
 * A simple next target. If every working set reached 8 reps, add weight (double for legs)
 * and aim for 6; otherwise repeat the weight and add one rep.
 */
export function suggest(ex: Exercise, from: Unit, to: Unit, routine: RoutineKey) {
  const sets = workingSets(ex)
  if (!sets.length) return null
  const top = Math.max(...sets.map((s) => s.weight))
  const reps = Math.min(...sets.filter((s) => s.weight === top).map((s) => s.reps))
  const weight = convert(top, from, to)
  if (top > 0 && sets.every((s) => s.weight === top && s.reps >= 8)) {
    const step = weightStep(to) * (routine === 'legs' ? 2 : 1)
    // Lands on a weight that can be loaded, even after a unit change.
    return { weight: Math.round((weight + step) / weightStep(to)) * weightStep(to), reps: 6, why: 'Every set hit 8+ reps last time' }
  }
  return { weight, reps: reps + 1, why: 'One more rep than last time' }
}

/** Totals for the "workout complete" screen. */
export function summarize(workout: Workout) {
  const sets = workout.exercises.flatMap(workingSets)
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

// ---------- Changing saved workouts ----------

export function saveEdit(data: Data, workout: Workout, now: number): Data {
  const edited = { ...workout, updatedAt: now }
  return { ...data, workouts: [...data.workouts.filter((w) => w.id !== workout.id), edited] }
}

export function remove(data: Data, id: number): Data {
  return {
    ...data,
    workouts: data.workouts.filter((w) => w.id !== id),
    deleted: [...(data.deleted ?? []).filter((x) => x !== id), id],
    revived: data.revived?.filter((x) => x !== id),
  }
}

/** Adds missing workouts back, and marks them so an earlier delete does not remove them again. */
export function restore(data: Data, workouts: Workout[]): Data {
  const have = new Set(data.workouts.map((w) => w.id))
  const missing = workouts.filter((w) => !have.has(w.id))
  const ids = new Set(missing.map((w) => w.id))
  return {
    ...data,
    workouts: [...data.workouts, ...missing],
    deleted: (data.deleted ?? []).filter((id) => !ids.has(id)),
    revived: [...new Set([...(data.revived ?? []), ...ids])],
  }
}
