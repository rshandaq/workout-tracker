// Pure progress calculations. Weights come back in the unit asked for. Warm-ups never count.
import { groupOf, GROUPS, muscleOf, type Group } from './muscles'
import { byDate, convert, nameKey, weekOf, workingSets, type Exercise, type RoutineKey, type Unit, type Workout } from './workouts'

const DAY = 86_400_000
const toTime = (iso: string) => Date.parse(`${iso}T00:00:00Z`)
export const addDays = (iso: string, days: number) => new Date(toTime(iso) + days * DAY).toISOString().slice(0, 10)

/** Estimated one-rep max (Epley formula). An estimate, less reliable above about 10 reps. */
export const oneRepMax = (weight: number, reps: number) => (reps <= 1 ? weight : weight * (1 + reps / 30))

const round = (n: number) => Math.round(n * 10) / 10

export function volume(exercises: Exercise[], from: Unit, to: Unit) {
  return Math.round(exercises.flatMap(workingSets).reduce((sum, s) => sum + convert(s.weight, from, to) * s.reps, 0))
}

export type Session = {
  date: string
  id: number
  routine: RoutineKey
  oneRm: number
  heaviest: number
  /** Most reps in one set. */
  reps: number
  volume: number
  minutes: number
  record: boolean
}
export type Kind = 'weight' | 'reps' | 'minutes'
export type History = { key: string; name: string; routine: RoutineKey; kind: Kind; sessions: Session[] }

/** The number that records, goals and trends are judged by. */
export const score = (s: Session, kind: Kind) => (kind === 'weight' ? s.oneRm : kind === 'reps' ? s.reps : s.minutes)

// Early sessions improve almost every time, so a record needs a baseline and a real margin.
const BASELINE = 3
const MARGIN = 1.01

/** Every exercise with its sessions, oldest first. */
export function histories(workouts: Workout[], unit: Unit): History[] {
  const byName = new Map<string, History>()
  for (const w of [...workouts].sort(byDate)) {
    for (const ex of w.exercises) {
      if (ex.sets && !workingSets(ex).length) continue
      const key = nameKey(ex.name)
      const sets = workingSets(ex).map((s) => ({ weight: convert(s.weight, w.unit, unit), reps: s.reps }))
      const history = byName.get(key) ?? { key, name: ex.name, routine: w.routine, kind: 'minutes' as Kind, sessions: [] }
      history.routine = w.routine
      history.sessions.push({
        date: w.date,
        id: w.id,
        routine: w.routine,
        oneRm: round(Math.max(0, ...sets.map((s) => oneRepMax(s.weight, s.reps)))),
        heaviest: Math.max(0, ...sets.map((s) => s.weight)),
        reps: Math.max(0, ...sets.map((s) => s.reps)),
        volume: volume([ex], w.unit, unit),
        minutes: ex.minutes ?? 0,
        record: false,
      })
      byName.set(key, history)
    }
  }
  for (const h of byName.values()) {
    h.kind = h.sessions.some((s) => s.heaviest > 0) ? 'weight' : h.sessions.some((s) => s.reps > 0) ? 'reps' : 'minutes'
    let best = 0
    h.sessions.forEach((s, i) => {
      const value = score(s, h.kind)
      s.record = h.kind !== 'minutes' && i >= BASELINE && value >= best * MARGIN && value > best
      best = Math.max(best, value)
    })
  }
  return [...byName.values()]
}

export function totals(workouts: Workout[], unit: Unit, after: string, upTo: string) {
  const inside = workouts.filter((w) => w.date > after && w.date <= upTo)
  return { workouts: inside.length, volume: inside.reduce((sum, w) => sum + volume(w.exercises, w.unit, unit), 0) }
}

/** Percent change, or null when there is nothing to compare with. */
export const change = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null)

export function weeklyVolume(workouts: Workout[], unit: Unit, today: string, weeks: number) {
  const thisMonday = weekOf(today)[0]
  const rows = new Map(Array.from({ length: weeks }, (_, i) => {
    const week = addDays(thisMonday, -7 * (weeks - 1 - i))
    return [week, { week, push: 0, pull: 0, legs: 0 }]
  }))
  for (const w of workouts) {
    const row = w.routine === 'recovery' ? undefined : rows.get(weekOf(w.date)[0])
    if (row && w.routine !== 'recovery') row[w.routine] += volume(w.exercises, w.unit, unit)
  }
  return [...rows.values()]
}

/** Average working sets a week for each muscle group. Untrained groups are included, at zero. */
export function muscleBalance(workouts: Workout[], after: string, upTo: string, weeks: number) {
  const inside = workouts.filter((w) => w.date > after && w.date <= upTo)
  // Someone two weeks in should not be averaged over a whole year.
  const first = inside.reduce((min, w) => (w.date < min ? w.date : min), upTo)
  const span = Math.min(weeks, Math.max(1, Math.ceil((toTime(upTo) - toTime(first) + DAY) / (7 * DAY))))
  const groups = new Map<Group, { sets: number; parts: Map<string, number> }>(GROUPS.map((g) => [g, { sets: 0, parts: new Map() }]))
  const unknown = new Set<string>()
  for (const ex of inside.flatMap((w) => w.exercises)) {
    const sets = workingSets(ex).length
    if (!sets) continue
    const group = groupOf(ex.name)
    if (!group) { unknown.add(ex.name); continue }
    const entry = groups.get(group)!
    entry.sets += sets
    entry.parts.set(muscleOf(ex.name), (entry.parts.get(muscleOf(ex.name)) ?? 0) + sets)
  }
  return {
    groups: [...groups].map(([group, { sets, parts }]) => ({
      group,
      perWeek: round(sets / span),
      parts: [...parts].map(([muscle, n]) => ({ muscle, perWeek: round(n / span) })).sort((x, y) => y.perWeek - x.perWeek),
    })),
    unknown: [...unknown],
  }
}

const daysBetween = (from: string, to: string) => Math.round((toTime(to) - toTime(from)) / DAY)
const inWeeks = (days: number) => `${Math.floor(days / 7)} weeks`

/** One or two plain sentences about the last four weeks. Empty until there is enough to say. */
export function insights(workouts: Workout[], unit: Unit, today: string): { kind: 'up' | 'gap' | 'even'; text: string }[] {
  const past = workouts.filter((w) => w.date <= today)
  if (past.length < 6) return []
  const idle = daysBetween(past.reduce((max, w) => (w.date > max ? w.date : max), ''), today)
  if (idle >= 14) return [{ kind: 'gap', text: `Your last workout was ${inWeeks(idle)} ago.` }]
  const result: ReturnType<typeof insights> = []

  const recent = addDays(today, -28)
  const earlier = addDays(today, -56)
  const gains = histories(past, unit).filter((h) => h.kind === 'weight').flatMap((h) => {
    const now = Math.max(0, ...h.sessions.filter((s) => s.date > recent).map((s) => s.oneRm))
    const before = Math.max(0, ...h.sessions.filter((s) => s.date > earlier && s.date <= recent).map((s) => s.oneRm))
    return before && now >= before * MARGIN ? [{ name: h.name, by: now - before, share: now / before }] : []
  }).sort((a, b) => b.share - a.share)
  if (gains[0]) {
    result.push({ kind: 'up', text: `${gains[0].name}: estimated max up ${Math.round(gains[0].by)} ${unit} in four weeks.` })
  }

  const lastTrained = new Map<Group, string>()
  for (const w of past) {
    for (const ex of w.exercises) {
      const group = workingSets(ex).length ? groupOf(ex.name) : null
      if (group && w.date > (lastTrained.get(group) ?? '')) lastTrained.set(group, w.date)
    }
  }
  // Nothing to compare for someone who logs only recovery.
  if (!lastTrained.size) return result
  const lapsed = [...lastTrained].map(([group, date]) => ({ group, days: daysBetween(date, today) }))
    .filter((g) => g.days >= 14).sort((a, b) => b.days - a.days)
  const never = GROUPS.filter((g) => !lastTrained.has(g)).map((g) => g.toLowerCase())
  if (lapsed[0]) result.push({ kind: 'gap', text: `You haven’t trained ${lapsed[0].group.toLowerCase()} in ${inWeeks(lapsed[0].days)}.` })
  else if (never.length) {
    result.push({ kind: 'gap', text: `You haven’t logged any ${new Intl.ListFormat('en', { type: 'disjunction' }).format(never)} work yet.` })
  } else result.push({ kind: 'even', text: 'You trained every muscle group in the last two weeks.' })
  return result
}

/** Weeks in a row with at least one workout. An empty current week does not break it yet. */
export function weekStreak(workouts: Workout[], today: string) {
  const trained = new Set(workouts.map((w) => weekOf(w.date)[0]))
  let week = weekOf(today)[0]
  if (!trained.has(week)) week = addDays(week, -7)
  let streak = 0
  while (trained.has(week)) {
    streak++
    week = addDays(week, -7)
  }
  return streak
}
