import { describe, expect, it } from 'vitest'
import { muscleOf } from './muscles'
import { change, histories, insights, muscleBalance, oneRepMax, totals, weeklyVolume, weekStreak } from './progress'
import { ROUTINES, type Workout } from './workouts'

const bench = (id: number, date: string, weight: number, reps: number, name = 'Bench press'): Workout =>
  ({ id, date, unit: 'lb', routine: 'push', exercises: [{ name, sets: [{ weight: 300, reps: 5, warmup: true }, { weight, reps }] }] })
const log = [bench(1, '2026-12-01', 135, 5), bench(2, '2026-12-08', 135, 8), bench(3, '2026-12-15', 135, 6)]

describe('progress', () => {
  it('estimates a one-rep max', () => {
    expect(oneRepMax(200, 1)).toBe(200)
    expect(oneRepMax(150, 10)).toBe(200)
  })

  it('needs a baseline and a real margin for a record', () => {
    const more = [...log, bench(4, '2026-12-16', 140, 8), bench(5, '2026-12-17', 140, 8), bench(6, '2026-12-18', 141, 8), bench(7, '2026-12-19', 145, 8)]
    expect(histories(more, 'lb')[0].sessions.map((s) => s.record)).toEqual([false, false, false, true, false, false, true])
  })

  it('treats different capitals as one exercise', () => {
    expect(histories([...log, bench(4, '2026-12-16', 140, 5, 'bench  Press')], 'lb')).toHaveLength(1)
  })

  it('totals a period without warm-ups, excluding its first day', () => {
    expect(totals(log, 'lb', '2026-12-01', '2026-12-15')).toEqual({ workouts: 2, volume: 1890 })
    expect([change(150, 100), change(150, 0)]).toEqual([50, null])
  })

  it('groups volume into weeks, including empty ones', () => {
    const weeks = weeklyVolume(log, 'lb', '2026-12-22', 3)
    expect(weeks.map((w) => [w.week, w.push])).toEqual([['2026-12-07', 1080], ['2026-12-14', 810], ['2026-12-21', 0]])
  })

  it('averages sets per muscle group over the weeks trained, with gaps at zero', () => {
    const arms: Workout = { ...log[2], id: 9, exercises: ['Biceps curl', 'Triceps pushdown', 'Sled drag'].map((name) => ({ name, sets: [{ weight: 50, reps: 10 }] })) }
    const { groups, unknown } = muscleBalance([...log, arms], '2025-12-22', '2026-12-15', 52)
    expect(Object.fromEntries(groups.map((g) => [g.group, g.perWeek]))).toEqual({ Chest: 1, Shoulders: 0, Arms: 0.7, Core: 0, Legs: 0, Back: 0 })
    expect(groups.find((g) => g.group === 'Arms')?.parts.map((p) => p.muscle)).toEqual(['Biceps', 'Triceps'])
    expect(unknown).toEqual(['Sled drag'])
  })

  it('says what improved and what is missing', () => {
    const today = '2026-12-22'
    const names = ['Bench press', 'Overhead press', 'Biceps curl', 'Squat', 'Barbell row']
    const full = (id: number, date: string, weight: number, extra: string[] = []): Workout =>
      ({ ...bench(id, date, weight, 1), exercises: [...names, ...extra].map((name, i) => ({ name, sets: [{ weight: i ? 100 : weight, reps: 1 }] })) })
    const base = ['2026-11-02', '2026-11-05', '2026-11-09', '2026-12-10', '2026-12-14'].map((d, i) => full(i + 1, d, 200))
    const texts = (list: Workout[]) => insights(list, 'lb', today).map((i) => i.text)
    expect(texts(base)).toEqual([])
    expect(texts([...base, full(6, '2026-12-20', 210)])).toEqual([
      'Bench press: estimated max up 10 lb in four weeks.', 'You haven’t logged any core work yet.'])
    expect(texts([...base, full(6, '2026-12-20', 200, ['Plank'])])).toEqual(['You trained every muscle group in the last two weeks.'])
    expect(texts([...base, full(6, '2026-11-30', 200, ['Plank'])])).toEqual(['You haven’t trained core in 3 weeks.'])
    expect(insights([...base, full(6, '2026-12-20', 200)], 'lb', '2027-01-12')[0].text).toBe('Your last workout was 3 weeks ago.')
  })

  it('knows the muscle for every built-in exercise', () => {
    const names = (['push', 'pull', 'legs'] as const).flatMap((r) => ROUTINES[r].exercises)
    expect(names.filter((n) => muscleOf(n) === 'Other')).toEqual([])
    expect([muscleOf('Leg curl'), muscleOf('Biceps curl'), muscleOf('Romanian deadlift'), muscleOf('Overhead press')])
      .toEqual(['Hamstrings', 'Biceps', 'Hamstrings', 'Shoulders'])
  })

  it('counts a streak of weeks', () => {
    expect(weekStreak(log, '2026-12-22')).toBe(3)
    expect(weekStreak(log, '2027-01-12')).toBe(0)
  })
})
