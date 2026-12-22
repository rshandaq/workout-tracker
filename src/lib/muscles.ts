// The main muscle worked, guessed from the exercise name. First match wins.
const RULES: [RegExp, string][] = [
  [/leg curl|hamstring|romanian|\brdl\b|good ?morning|nordic/, 'Hamstrings'],
  [/hip thrust|glute|kickback/, 'Glutes'],
  [/calf|calves/, 'Calves'],
  [/squat|leg press|leg extension|lunge|step-?up|split/, 'Quads'],
  [/tricep|pushdown|skull|close-?grip/, 'Triceps'],
  [/overhead press|shoulder|lateral raise|military|arnold|face pull|rear delt|front raise|upright/, 'Shoulders'],
  [/bench|chest|push-?up|\bfly|flye|dip|incline|pec/, 'Chest'],
  [/deadlift|row|pull-?up|chin-?up|pulldown|pullover|shrug|back/, 'Back'],
  [/curl/, 'Biceps'],
  [/plank|crunch|sit-?up|\bab|core|leg raise|twist/, 'Core'],
]

export const muscleOf = (name: string) => RULES.find(([pattern]) => pattern.test(name.toLowerCase()))?.[1] ?? 'Other'

export const GROUPS = ['Chest', 'Shoulders', 'Arms', 'Core', 'Legs', 'Back'] as const
export type Group = (typeof GROUPS)[number]

const GROUP_OF: Record<string, Group> = {
  Chest: 'Chest', Shoulders: 'Shoulders', Back: 'Back', Core: 'Core', Biceps: 'Arms', Triceps: 'Arms',
  Quads: 'Legs', Hamstrings: 'Legs', Glutes: 'Legs', Calves: 'Legs',
}

/** The larger group, or null for an exercise the rules do not recognise. */
export const groupOf = (name: string): Group | null => GROUP_OF[muscleOf(name)] ?? null
