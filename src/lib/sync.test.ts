import { describe, expect, it } from 'vitest'
import { merge, plan, type Local } from './sync'
import type { Workout } from './workouts'

const w = (id: number, updatedAt?: number): Workout =>
  ({ id, date: '2026-12-01', unit: 'lb', routine: 'push', exercises: [{ name: 'Bench press', sets: [{ weight: 100, reps: 5 }] }], ...(updatedAt ? { updatedAt } : {}) })
const local = (changes: Partial<Local>): Local => ({ workouts: [], deleted: [], revived: [], ...changes })
const live = (id: number, updatedAt?: number) => ({ id, data: w(id, updatedAt), deleted: false })
const dead = (id: number) => ({ id, data: null, deleted: true })

describe('sync plan', () => {
  it('uploads new workouts and downloads missing ones', () => {
    const result = plan(local({ workouts: [w(1)] }), [live(2)])
    expect(result.upload).toEqual([w(1)])
    expect(result.take).toEqual([w(2)])
  })

  it('does nothing when both sides match', () => {
    expect(plan(local({ workouts: [w(1, 5)] }), [live(1, 5)])).toEqual({ upload: [], erase: [], take: [], drop: [] })
  })

  it('lets the newest edit win, either way', () => {
    expect(plan(local({ workouts: [w(1, 9)] }), [live(1, 5)]).upload).toEqual([w(1, 9)])
    expect(plan(local({ workouts: [w(1)] }), [live(1, 5)]).take).toEqual([w(1, 5)])
  })

  it('sends a local delete and does not bring the workout back', () => {
    const result = plan(local({ deleted: [1] }), [live(1)])
    expect(result.erase).toEqual([1])
    expect(result.take).toEqual([])
  })

  it('applies a delete made elsewhere, unless it was restored here', () => {
    expect(plan(local({ workouts: [w(1)] }), [dead(1)])).toMatchObject({ drop: [1], upload: [] })
    expect(plan(local({ workouts: [w(1)], revived: [1] }), [dead(1)])).toMatchObject({ drop: [], upload: [w(1)] })
  })

  it('ignores unreadable rows', () => {
    expect(plan(local({}), [{ id: 3, data: { nonsense: true }, deleted: false }]).take).toEqual([])
  })

  it('keeps changes made while a sync was running', () => {
    // 1 was edited here, 2 was deleted here, 3 is new from the database.
    expect(merge([w(1, 9)], [w(1, 5), w(2), w(3)], [], new Set([2]))).toEqual([w(1, 9), w(3)])
  })
})
