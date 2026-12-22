import { describe, expect, it } from 'vitest'
import {
  checkDraft, cleanWorkout, completeExercise, convert, editDraft, exerciseProgress, isRealDate, isWorkout, lastEntry, matchName, nextExercise, remove, restore, salvage,
  saveEdit, startDraft, suggest, summarize, weekOf, type Data, type Draft, type Workout,
} from './workouts'

const TODAY = '2026-12-22'
const workout = (id: number, date: string, exercises: Workout['exercises']): Workout => ({ id, date, unit: 'lb', routine: 'push', exercises })
const draft = (exercises: Draft['exercises'], changes: Partial<Draft> = {}): Draft =>
  ({ id: 99, date: '2026-12-01', unit: 'lb', routine: 'push', exercises, ...changes })
const bench = (weight: string, reps: string, done = true) => ({ name: 'Bench press', sets: [{ weight, reps, done }] })
const history = [
  workout(2, '2026-12-10', [{ name: 'Bench press', sets: [{ weight: 45, reps: 10, warmup: true }, { weight: 140, reps: 5 }, { weight: 145, reps: 3 }] }]),
  workout(1, '2026-12-03', [{ name: 'Bench press', sets: [{ weight: 135, reps: 5 }] }, { name: 'Pull-up', sets: [{ weight: 0, reps: 8 }] }]),
]
const data = (changes: Partial<Data> = {}): Data => ({ unit: 'lb', workouts: history, draft: null, ...changes })

describe('reading stored data', () => {
  it('keeps good workouts when one is bad, and hands the bad one back', () => {
    const broken = { ...history[0], id: 3, date: '12026-12-22' }
    const { data: kept, bad } = salvage({ unit: 'kg', workouts: [...history, broken], draft: null })
    expect(kept.workouts).toEqual(history)
    expect(kept.unit).toBe('kg')
    expect(bad).toEqual([broken])
  })

  it('survives nonsense', () => {
    expect(salvage(null).data.workouts).toEqual([])
    expect(salvage({ draft: { exercises: 5 }, workouts: 'x' }).bad).toHaveLength(1)
  })

  it('accepts only real dates', () => {
    expect(isRealDate('2026-02-28')).toBe(true)
    expect(['2026-02-30', '12026-12-22', '0026-12-22', '', null].some(isRealDate)).toBe(false)
  })
})

describe('names', () => {
  it('matches spelling already in use', () => {
    expect(matchName(' bench  PRESS ', ['Bench press'])).toBe('Bench press')
    expect(matchName(' Cable  fly ', ['Bench press'])).toBe('Cable fly')
    expect(lastEntry(history, 'bench press')?.date).toBe('2026-12-10')
  })
})

describe('drafts', () => {
  it('starts from the last session of that routine, with nothing ticked', () => {
    const d = startDraft(history, 'push', 'lb', TODAY, 5)
    expect(d.exercises[0].sets?.map((s) => [s.weight, s.reps, !!s.warmup, !!s.done]))
      .toEqual([['45', '10', true, false], ['140', '5', false, false], ['145', '3', false, false]])
    expect(startDraft(history, 'legs', 'lb', TODAY, 5).exercises).toEqual([])
  })

  it('saves only ticked sets when asked', () => {
    const d = draft([{ name: 'Bench press', sets: [{ weight: '135', reps: '5', done: true }, { weight: '135', reps: '5' }, { weight: '', reps: '' }] }])
    expect(cleanWorkout(d, true)?.exercises[0].sets).toHaveLength(1)
    expect(cleanWorkout(d)?.exercises[0].sets).toHaveLength(2)
    expect(cleanWorkout(draft([bench('', '')]))).toBeNull()
  })

  it('opens and saves an edit without changing anything else', () => {
    expect(cleanWorkout(editDraft(history[0]), true)).toEqual(history[0])
  })

  it('tracks each exercise and finds the next one', () => {
    const ex = (name: string, ...done: boolean[]) => ({ name, sets: [...done.map((d) => ({ weight: '100', reps: '5', done: d })), { weight: '', reps: '' }] })
    const [a, b, c] = [ex('A', false), ex('B', true, false), ex('C', true, true)]
    expect(exerciseProgress(b)).toEqual({ done: 1, total: 2, complete: false })
    expect(exerciseProgress(c).complete).toBe(true)
    expect(exerciseProgress(ex('D')).complete).toBe(false)
    expect(exerciseProgress(completeExercise(b))).toEqual({ done: 2, total: 2, complete: true })
    expect(exerciseProgress({ name: 'Walk', minutes: '30' }).complete).toBe(true)
    expect(nextExercise([a, b, c])?.name).toBe('A')
    expect(nextExercise([a, b, c], 1)?.name).toBe('A')
    expect(nextExercise([c, c], 0)).toBeNull()
  })

  it('blocks impossible dates and empty workouts', () => {
    expect(checkDraft(draft([bench('135', '5')], { date: '2027-01-01' }), [], TODAY).blocking).toMatch(/future/)
    expect(checkDraft(draft([bench('135', '5')], { date: '12026-12-22' }), [], TODAY).blocking).toMatch(/valid/)
    expect(checkDraft(draft([bench('', '')]), [], TODAY).blocking).toMatch(/reps/)
    expect(checkDraft(draft([bench('135', '5')]), [], TODAY)).toEqual({ blocking: null, warnings: [], ticked: 1, unticked: 0 })
  })

  it('warns about missing reps, missing weight and unlikely weight', () => {
    const warn = (weight: string, reps: string) => checkDraft(draft([bench(weight, reps), bench('100', '5')]), history, TODAY).warnings
    expect(warn('155', '')[0]).toMatch(/no reps/)
    expect(warn('', '8')[0]).toMatch(/no weight/)
    expect(warn('1350', '5')[0]).toMatch(/far above your best of 145/)
    expect(checkDraft(draft([{ name: 'Pull-up', sets: [{ weight: '', reps: '8', done: true }] }]), history, TODAY).warnings).toEqual([])
  })
})

describe('suggestions', () => {
  const ex = (weight: number, ...reps: number[]) => ({ name: 'Bench press', sets: reps.map((r) => ({ weight, reps: r })) })
  it('adds weight after 8 reps on every set, otherwise a rep', () => {
    expect(suggest(ex(135, 8, 9), 'lb', 'lb', 'push')).toMatchObject({ weight: 140, reps: 6 })
    expect(suggest(ex(135, 8, 9), 'lb', 'lb', 'legs')).toMatchObject({ weight: 145, reps: 6 })
    expect(suggest(ex(135, 8, 7), 'lb', 'lb', 'push')).toMatchObject({ weight: 135, reps: 8 })
    expect(suggest(ex(135, 8), 'lb', 'kg', 'push')).toMatchObject({ weight: 62.5 }) // 61.2 kg, up to a loadable weight
  })
})

describe('changes', () => {
  it('edits, deletes and undoes', () => {
    expect(saveEdit(data(), { ...history[0], note: 'x' }, 7).workouts.find((w) => w.id === 2)).toMatchObject({ note: 'x', updatedAt: 7 })
    const deleted = remove(data(), 2)
    expect(deleted).toMatchObject({ deleted: [2], workouts: [history[1]] })
    expect(restore(deleted, [history[0]])).toMatchObject({ deleted: [], revived: [2] })
  })

  it('totals a workout without warm-ups', () => {
    expect(summarize(history[0])).toEqual({ exercises: 1, sets: 2, volume: 1135, minutes: 0 })
    expect(convert(100, 'kg', 'lb')).toBe(220.5)
    expect(isWorkout(history[0])).toBe(true)
  })

  it('lists the week from Monday to Sunday', () => {
    const week = weekOf('2026-12-27') // a Sunday
    expect([week.length, week[0], week[6]]).toEqual([7, '2026-12-21', '2026-12-27'])
  })
})
