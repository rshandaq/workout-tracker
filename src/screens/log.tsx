import { Plus, RotateCcw, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { ConfirmButton } from '@/components/confirm-button'
import { RoutineIcon } from '@/components/routine-icon'
import { ScreenTitle } from '@/components/screen-title'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spotlight } from '@/components/ui/spotlight-new'
import { describeExercise, prettyDate, today } from '@/lib/format'
import { ROUTINE_STYLE } from '@/lib/routine-style'
import type { SetData } from '@/lib/use-data'
import {
  byDate, cleanWorkout, convert, lastEntry, ROUTINES, weekOf,
  type Data, type Draft, type DraftExercise, type RoutineKey, type Workout,
} from '@/lib/workouts'

type Props = { data: Data; setData: SetData; onFinish: (workout: Workout) => void }

export function LogScreen({ data, setData, onFinish }: Props) {
  if (!data.draft) return <Home data={data} setData={setData} />
  return <DraftForm data={data} draft={data.draft} setData={setData} onFinish={onFinish} />
}

const FIELD = 'h-12 rounded-xl border-0 bg-secondary text-center text-lg font-semibold tabular-nums dark:bg-secondary'

function Home({ data, setData }: { data: Data; setData: SetData }) {
  const start = (routine: RoutineKey) =>
    setData((d) => ({ ...d, draft: { id: Date.now(), date: today(), routine, unit: d.unit, exercises: [] } }))

  const now = today()
  const week = weekOf(now)
  const thisWeek = data.workouts.filter((w) => week.includes(w.date))
  const newestFirst = [...data.workouts].sort(byDate).reverse()

  return (
    <div className="space-y-4">
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-96 overflow-hidden opacity-80 [mask-image:linear-gradient(to_bottom,black_40%,transparent)]">
        <Spotlight />
      </div>
      <ScreenTitle eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}>
        Workouts
      </ScreenTitle>

      <Card className="rounded-3xl border-0 ring-0">
        <CardContent>
          <p className="text-sm font-semibold text-muted-foreground">This week</p>
          <p className="mb-3 text-3xl font-bold tabular-nums">
            {thisWeek.length} <span className="text-base font-semibold text-muted-foreground">{thisWeek.length === 1 ? 'workout' : 'workouts'}</span>
          </p>
          <ol className="flex justify-between">
            {week.map((date) => {
              const done = thisWeek.find((w) => w.date === date)
              const day = new Date(`${date}T12:00`)
              const DoneIcon = done && ROUTINE_STYLE[done.routine].icon
              return (
                <li key={date} className="flex flex-col items-center gap-1.5"
                  aria-label={`${day.toLocaleDateString(undefined, { weekday: 'long' })}: ${done ? ROUTINES[done.routine].label : 'no workout'}`}>
                  <span className="text-xs font-semibold text-muted-foreground">{day.toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
                  <span className={`flex size-8 items-center justify-center rounded-full text-xs font-bold ${done ? 'text-white dark:text-black' : 'bg-secondary'} ${date === now ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''}`}
                    style={done && { background: ROUTINE_STYLE[done.routine].color }}>
                    {DoneIcon ? <DoneIcon aria-hidden className="size-4" strokeWidth={3} /> : day.getDate()}
                  </span>
                </li>
              )
            })}
          </ol>
        </CardContent>
      </Card>

      <h2 className="pt-2 text-xl font-bold">Start a workout</h2>
      <div className="grid grid-cols-2 gap-3">
        {(Object.keys(ROUTINES) as RoutineKey[]).map((key, i) => {
          const last = newestFirst.find((w) => w.routine === key)
          return (
            <motion.button key={key} type="button" onClick={() => start(key)}
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', bounce: 0.25, delay: i * 0.05 }}
              className="relative flex h-40 flex-col items-start justify-between overflow-hidden rounded-3xl bg-card p-4 text-left shadow-sm">
              <span aria-hidden className="absolute -top-10 -right-10 size-32 rounded-full opacity-25 blur-2xl"
                style={{ background: ROUTINE_STYLE[key].color }} />
              <RoutineIcon routine={key} />
              <span>
                <span className="block text-xl font-bold">{ROUTINES[key].label}</span>
                <span className="block text-xs leading-snug text-muted-foreground">
                  {last ? `Last: ${prettyDate(last.date)}` : ROUTINE_STYLE[key].hint}
                </span>
              </span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

function DraftForm({ data, draft, setData, onFinish }: Props & { draft: Draft }) {
  const [custom, setCustom] = useState('')
  const [error, setError] = useState('')
  const update = (changes: Partial<Draft>) => {
    setError('')
    setData((d) => ({ ...d, draft: d.draft && { ...d.draft, ...changes } }))
  }
  const setExercises = (exercises: DraftExercise[]) => update({ exercises })

  const add = (name: string) => {
    if (!name || draft.exercises.some((e) => e.name === name)) return
    const ex = draft.routine === 'recovery' ? { name, minutes: '' } : { name, sets: [{ weight: '', reps: '' }] }
    setExercises([...draft.exercises, ex])
    setCustom('')
  }

  // Preset exercises plus any custom ones logged before under this routine.
  const logged = data.workouts.filter((w) => w.routine === draft.routine).flatMap((w) => w.exercises.map((e) => e.name))
  const names = [...new Set([...ROUTINES[draft.routine].exercises, ...logged])]
    .filter((n) => !draft.exercises.some((e) => e.name === n))

  const finish = () => {
    const workout = cleanWorkout(draft)
    if (!workout) {
      setError(draft.routine === 'recovery' ? 'Enter minutes for at least one activity.' : 'Enter reps for at least one set.')
      return
    }
    setData((d) => ({ ...d, workouts: [...d.workouts, workout], draft: null }))
    onFinish(workout)
  }

  return (
    <div className="space-y-4">
      <ScreenTitle eyebrow="In progress">
        <span className="flex items-center gap-3"><RoutineIcon routine={draft.routine} />{ROUTINES[draft.routine].label} day</span>
      </ScreenTitle>
      <Input type="date" className="h-11 w-auto appearance-none rounded-full border-0 bg-card px-4 font-medium dark:bg-card"
        aria-label="Workout date" value={draft.date} onChange={(e) => update({ date: e.target.value || today() })} />

      <AnimatePresence initial={false}>
        {draft.exercises.map((ex, i) => (
          <motion.div key={ex.name} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }} transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}>
            <ExerciseCard data={data} draft={draft} exercise={ex}
              onChange={(next) => setExercises(draft.exercises.map((e, j) => (j === i ? next : e)))}
              onRemove={() => setExercises(draft.exercises.filter((_, j) => j !== i))} />
          </motion.div>
        ))}
      </AnimatePresence>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">{draft.routine === 'recovery' ? 'Add an activity' : 'Add an exercise'}</h2>
        <div className="flex flex-wrap gap-2">
          {names.map((n) => (
            <motion.button key={n} type="button" whileTap={{ scale: 0.94 }} onClick={() => add(n)}
              className="flex h-11 items-center gap-1.5 rounded-full bg-card px-4 text-sm font-semibold shadow-sm">
              <Plus className="size-4 text-primary" />{n}
            </motion.button>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(custom.trim()) }}>
          <Input className="h-11 rounded-full border-0 bg-card px-4 dark:bg-card" placeholder="Or type your own"
            aria-label="Custom exercise name" maxLength={60} value={custom} onChange={(e) => setCustom(e.target.value)} />
          <Button type="submit" variant="secondary" className="h-11 rounded-full px-5">Add</Button>
        </form>
      </section>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button className="h-13 w-full rounded-full text-base font-semibold shadow-lg shadow-primary/25" onClick={finish}>
        Finish workout
      </Button>
      <div className="text-center">
        <ConfirmButton title="Discard this workout?" description="What you typed will be lost." action="Discard"
          onConfirm={() => setData((d) => ({ ...d, draft: null }))}>
          Discard workout
        </ConfirmButton>
      </div>
    </div>
  )
}

type CardProps = {
  data: Data
  draft: Draft
  exercise: DraftExercise
  onChange: (next: DraftExercise) => void
  onRemove: () => void
}

function ExerciseCard({ data, draft, exercise, onChange, onRemove }: CardProps) {
  const last = lastEntry(data.workouts, exercise.name)
  const sets = exercise.sets
  const untouched = sets?.every((s) => !s.weight && !s.reps)

  const repeatLast = () => {
    if (!last?.sets) return
    onChange({
      ...exercise,
      sets: last.sets.map((s) => ({ weight: s.weight ? String(convert(s.weight, last.unit, draft.unit)) : '', reps: String(s.reps) })),
    })
  }

  return (
    <Card className="rounded-3xl border-0 ring-0">
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold">{exercise.name}</h3>
          <Button variant="ghost" className="size-11 rounded-full text-muted-foreground" aria-label={`Remove ${exercise.name}`} onClick={onRemove}>
            <X className="size-5" />
          </Button>
        </div>
        {last && (
          <p className="text-sm text-muted-foreground">
            Last ({prettyDate(last.date)}): {describeExercise(last, last.unit, data.unit)}
          </p>
        )}
        {sets ? (
          <>
            <div aria-hidden className="grid grid-cols-[1.5rem_1fr_1fr_2.75rem] gap-2 text-center text-xs font-semibold text-muted-foreground uppercase">
              <span>Set</span><span>{draft.unit}</span><span>Reps</span>
            </div>
            {sets.map((set, i) => {
              const patch = (changes: Partial<typeof set>) =>
                onChange({ ...exercise, sets: sets.map((s, j) => (j === i ? { ...s, ...changes } : s)) })
              return (
                <div key={i} className="grid grid-cols-[1.5rem_1fr_1fr_2.75rem] items-center gap-2">
                  <span className="text-center text-sm font-bold text-muted-foreground">{i + 1}</span>
                  <Input type="number" inputMode="decimal" min="0" step="any" className={FIELD} value={set.weight}
                    placeholder="–" aria-label={`Set ${i + 1} weight (${draft.unit})`}
                    onChange={(e) => patch({ weight: e.target.value })} />
                  <Input type="number" inputMode="numeric" min="0" className={FIELD} value={set.reps}
                    placeholder="–" aria-label={`Set ${i + 1} reps`} onChange={(e) => patch({ reps: e.target.value })} />
                  <Button variant="ghost" className="size-11 rounded-full text-muted-foreground" aria-label={`Remove set ${i + 1}`}
                    onClick={() => onChange({ ...exercise, sets: sets.filter((_, j) => j !== i) })}>
                    <X className="size-4" />
                  </Button>
                </div>
              )
            })}
            <div className="flex gap-2">
              <Button variant="secondary" className="h-11 flex-1 rounded-full"
                onClick={() => onChange({ ...exercise, sets: [...sets, { ...(sets.at(-1) ?? { weight: '', reps: '' }) }] })}>
                <Plus /> Add set
              </Button>
              {last?.sets && untouched && (
                <Button variant="secondary" className="h-11 flex-1 rounded-full" onClick={repeatLast}>
                  <RotateCcw /> Repeat last
                </Button>
              )}
            </div>
          </>
        ) : (
          <label className="flex items-center gap-3">
            <Input type="number" inputMode="numeric" min="0" className={FIELD} placeholder="–" aria-label="Minutes"
              value={exercise.minutes} onChange={(e) => onChange({ ...exercise, minutes: e.target.value })} />
            <span className="text-sm font-semibold text-muted-foreground">minutes</span>
          </label>
        )}
      </CardContent>
    </Card>
  )
}
