import { isWorkout, type Workout } from './workouts'

export type Row = { id: number; data: unknown; deleted: boolean }
export type Local = { workouts: Workout[]; deleted: number[]; revived: number[] }

const version = (w: Workout) => w.updatedAt ?? 0

/**
 * Works out how to bring this device and the database into line. For an edited workout the
 * newest edit wins. `revived` are ids restored after a delete, which outrank that delete.
 */
export function plan(local: Local, rows: Row[]) {
  const remote = new Map(rows.map((r) => [r.id, r]))
  const mine = new Map(local.workouts.map((w) => [w.id, w]))
  const gone = new Set(local.deleted)
  const revived = new Set(local.revived)
  const live = rows.filter((r) => !r.deleted && !gone.has(r.id)).map((r) => r.data).filter(isWorkout)
  return {
    upload: local.workouts.filter((w) => {
      if (gone.has(w.id)) return false
      const row = remote.get(w.id)
      if (!row) return true
      if (row.deleted) return revived.has(w.id)
      return !isWorkout(row.data) || version(w) > version(row.data)
    }),
    erase: local.deleted.filter((id) => !remote.get(id)?.deleted),
    take: live.filter((w) => !mine.has(w.id) || version(w) > version(mine.get(w.id)!)),
    drop: rows.filter((r) => r.deleted && mine.has(r.id) && !revived.has(r.id)).map((r) => r.id),
  }
}

/** Applies what came down, without undoing anything changed here while syncing. */
export function merge(current: Workout[], take: Workout[], drop: number[], gone: Set<number>): Workout[] {
  const result = new Map(current.filter((w) => !drop.includes(w.id)).map((w) => [w.id, w]))
  for (const w of take) {
    const have = result.get(w.id)
    if (!gone.has(w.id) && (!have || version(w) > version(have))) result.set(w.id, w)
  }
  return [...result.values()]
}
