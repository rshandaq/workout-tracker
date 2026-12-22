import { describe, expect, it } from 'vitest'
import { plan, type Local } from './sync'
import type { Workout } from './workouts'

const w = (id: number): Workout => ({ id, date: '2026-12-01', unit: 'lb', routine: 'push', exercises: [{ name: 'Bench press', sets: [{ weight: 100, reps: 5 }] }] })
const local = (changes: Partial<Local>): Local => ({ workouts: [], deleted: [], revived: [], ...changes })
const live = (id: number) => ({ id, data: w(id), deleted: false })
const dead = (id: number) => ({ id, data: null, deleted: true })

describe('sync plan', () => {
  it('uploads new workouts and downloads missing ones', () => {
    const result = plan(local({ workouts: [w(1)] }), [live(2)])
    expect(result.upload).toEqual([w(1)])
    expect(result.add).toEqual([w(2)])
  })

  it('sends a local delete and does not bring the workout back', () => {
    const result = plan(local({ deleted: [1] }), [live(1)])
    expect(result.erase).toEqual([1])
    expect(result.add).toEqual([])
  })

  it('applies a delete made on another device', () => {
    const result = plan(local({ workouts: [w(1)] }), [dead(1)])
    expect(result.drop).toEqual([1])
    expect(result.upload).toEqual([])
  })

  it('keeps a workout restored from a backup', () => {
    const result = plan(local({ workouts: [w(1)], revived: [1] }), [dead(1)])
    expect(result.upload).toEqual([w(1)])
    expect(result.drop).toEqual([])
  })

  it('ignores unreadable rows', () => {
    expect(plan(local({}), [{ id: 3, data: { nonsense: true }, deleted: false }]).add).toEqual([])
  })
})
