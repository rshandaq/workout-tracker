import { expect, it } from 'vitest'
import { describeExercise } from './format'

it('groups identical sets and marks warm-ups', () => {
  const set = { weight: 225, reps: 8 }
  expect(describeExercise({ name: 'Squat', sets: [{ weight: 135, reps: 5, warmup: true }, set, set, { weight: 0, reps: 9 }] }, 'lb', 'lb'))
    .toBe('135 lb × 5 (warm-up), 2 × 225 lb × 8, 9 reps')
})
