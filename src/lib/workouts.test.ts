import { describe, expect, it } from 'vitest'
import { cleanWorkout, convert, isValidData, lastEntry, summarize, trend, weekOf, type Draft, type Workout } from './workouts'

const workout = (id: number, date: string, exercises: Workout['exercises']): Workout => ({ id, date, unit: 'lb', routine: 'push', exercises })
const draft = (routine: Draft['routine'], exercises: Draft['exercises']): Draft => ({ id: 1, date: '2026-12-01', unit: 'lb', routine, exercises })

const history = [
  workout(2, '2026-12-10', [{ name: 'Bench press', sets: [{ weight: 140, reps: 5 }, { weight: 145, reps: 3 }] }]),
  workout(1, '2026-12-03', [
    { name: 'Bench press', sets: [{ weight: 135, reps: 5 }] },
    { name: 'Pull-up', sets: [{ weight: 0, reps: 8 }, { weight: 0, reps: 6 }] },
  ]),
]

describe('workouts', () => {
  it('converts units', () => {
    expect(convert(100, 'kg', 'lb')).toBe(220.5)
    expect(convert(135, 'lb', 'lb')).toBe(135)
  })

  it('does not save an empty draft', () => {
    expect(cleanWorkout(draft('push', [{ name: 'Bench press', sets: [{ weight: '', reps: '' }] }]))).toBeNull()
  })

  it('drops blank sets', () => {
    const saved = cleanWorkout(draft('push', [{ name: 'Bench press', sets: [{ weight: '135', reps: '5' }, { weight: '135', reps: '' }] }]))
    expect(saved?.exercises).toEqual([{ name: 'Bench press', sets: [{ weight: 135, reps: 5 }] }])
  })

  it('keeps recovery minutes', () => {
    const saved = cleanWorkout(draft('recovery', [{ name: 'Walk', minutes: '30' }, { name: 'Yoga', minutes: '' }]))
    expect(saved?.exercises).toEqual([{ name: 'Walk', minutes: 30 }])
  })

  it('finds the newest entry', () => {
    expect(lastEntry(history, 'Bench press')?.date).toBe('2026-12-10')
    expect(lastEntry(history, 'Squat')).toBeNull()
  })

  it('trends the heaviest set, oldest first', () => {
    expect(trend(history, 'Bench press', 'lb')).toEqual({
      metric: 'weight',
      points: [{ date: '2026-12-03', value: 135 }, { date: '2026-12-10', value: 145 }],
    })
  })

  it('trends total reps for bodyweight exercises', () => {
    expect(trend(history, 'Pull-up', 'lb')).toEqual({ metric: 'reps', points: [{ date: '2026-12-03', value: 14 }] })
  })

  it('accepts a good backup and rejects a bad one', () => {
    expect(isValidData({ unit: 'lb', workouts: history })).toBe(true)
    expect(isValidData({ unit: 'lb', workouts: [{ id: 1 }] })).toBe(false)
  })

  it('totals a workout', () => {
    expect(summarize(history[0])).toEqual({ exercises: 1, sets: 2, volume: 1135, minutes: 0 })
  })

  it('lists the week from Monday to Sunday', () => {
    const week = weekOf('2026-12-27') // a Sunday
    expect(week).toHaveLength(7)
    expect([week[0], week[6]]).toEqual(['2026-12-21', '2026-12-27'])
  })
})
