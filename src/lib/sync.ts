import { isValidData, type Workout } from './workouts'

export type Row = { id: number; data: unknown; deleted: boolean }
export type Local = { workouts: Workout[]; deleted: number[]; revived: number[] }

const isWorkout = (value: unknown): value is Workout => isValidData({ unit: 'lb', workouts: [value] })

/**
 * Works out how to bring this device and the database into line. Workouts are never edited,
 * only added or deleted. `revived` are ids restored from a backup, which outrank a delete.
 */
export function plan(local: Local, rows: Row[]) {
  const remote = new Map(rows.map((r) => [r.id, r]))
  const have = new Set(local.workouts.map((w) => w.id))
  const gone = new Set(local.deleted)
  const revived = new Set(local.revived)
  return {
    upload: local.workouts.filter((w) => !gone.has(w.id) && (!remote.has(w.id) || (remote.get(w.id)!.deleted && revived.has(w.id)))),
    erase: local.deleted.filter((id) => !remote.get(id)?.deleted),
    add: rows.filter((r) => !r.deleted && !have.has(r.id) && !gone.has(r.id)).map((r) => r.data).filter(isWorkout),
    drop: rows.filter((r) => r.deleted && have.has(r.id) && !revived.has(r.id)).map((r) => r.id),
  }
}
