import { Plus } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ConfirmButton } from '@/components/confirm-button'
import { ExerciseCard } from '@/components/exercise-card'
import { RoutineIcon } from '@/components/routine-icon'
import { ScreenTitle } from '@/components/screen-title'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { today } from '@/lib/format'
import {
  checkDraft, cleanWorkout, exerciseProgress, matchName, nameKey, nextExercise, ROUTINES, type Draft, type DraftExercise, type Workout,
} from '@/lib/workouts'

type Props = {
  mode: 'log' | 'edit'
  workouts: Workout[]
  draft: Draft
  onChange: (draft: Draft) => void
  onSave: (workout: Workout) => void
  onCancel: () => void
  onTick?: () => void
}

export function WorkoutEditor({ mode, workouts, draft, onChange, onSave, onCancel, onTick }: Props) {
  const [custom, setCustom] = useState('')
  const [error, setError] = useState('')
  const [review, setReview] = useState<ReturnType<typeof checkDraft> | null>(null)
  const label = ROUTINES[draft.routine].label
  const logging = mode === 'log'

  const update = (changes: Partial<Draft>) => {
    setError('')
    onChange({ ...draft, ...changes })
  }
  // One exercise open at a time. When editing, start closed so the right one is easy to find.
  const [open, setOpen] = useState<string | null>(() =>
    draft.exercises.length === 1 ? draft.exercises[0].name : logging ? (nextExercise(draft.exercises)?.name ?? null) : null)
  const finishButton = useRef<HTMLButtonElement>(null)
  const [moved, setMoved] = useState(0)

  // After moving on, bring the newly opened exercise (or the finish button) into view.
  useEffect(() => {
    if (!moved) return
    const target = open ? document.querySelector<HTMLElement>(`[data-exercise="${CSS.escape(open)}"]`) : finishButton.current
    target?.focus({ preventScroll: true })
    // Wait for the finished exercise to close, or the target would still be moving.
    const timer = setTimeout(() => target?.scrollIntoView({
      block: open ? 'start' : 'center',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    }), 280)
    return () => clearTimeout(timer)
  }, [moved])
  const moveTo = (name: string | null) => { setOpen(name); setMoved((n) => n + 1) }
  const finished = draft.exercises.filter((e) => exerciseProgress(e).complete).length

  const setExercises = (exercises: DraftExercise[]) => update({ exercises })

  // Preset exercises plus any custom ones logged before under this routine.
  const logged = workouts.filter((w) => w.routine === draft.routine).flatMap((w) => w.exercises.map((e) => e.name))
  const known = [...new Map([...ROUTINES[draft.routine].exercises, ...logged].map((n) => [nameKey(n), n] as const).reverse()).values()].reverse()
  const inUse = new Set(draft.exercises.map((e) => nameKey(e.name)))
  const names = known.filter((n) => !inUse.has(nameKey(n)))

  const add = (typed: string) => {
    const name = matchName(typed, known)
    if (!name) return
    setCustom('')
    if (inUse.has(nameKey(name))) return
    moveTo(name)
    setExercises([...draft.exercises, draft.routine === 'recovery' ? { name, minutes: '' } : { name, sets: [{ weight: '', reps: '', done: !logging }] }])
  }

  const save = (tickedOnly: boolean) => {
    const workout = cleanWorkout(draft, tickedOnly)
    setReview(null)
    if (workout) onSave(workout)
  }
  const finish = () => {
    const check = checkDraft(draft, workouts, today())
    if (check.blocking) setError(check.blocking)
    else if (check.warnings.length || (logging && check.unticked)) setReview(check)
    else save(false)
  }
  const unticked = logging ? (review?.unticked ?? 0) : 0

  return (
    <div className="space-y-4">
      <ScreenTitle eyebrow={logging ? 'In progress' : 'Editing'}>
        <span className="flex items-center gap-3"><RoutineIcon routine={draft.routine} />{label} day</span>
      </ScreenTitle>
      <div className="flex items-center gap-4">
        <Input type="date" min="2000-01-01" max={today()} aria-label="Workout date" value={draft.date}
          className="h-11 w-auto shrink-0 appearance-none rounded-full border-0 bg-card px-4 font-medium dark:bg-card"
          onChange={(e) => update({ date: e.target.value })} />
        {logging && draft.exercises.length > 1 && (
          <div className="flex-1">
            <p role="status" className="text-sm font-semibold text-muted-foreground">
              {finished} of {draft.exercises.length} <span className="sr-only">exercises </span>done
            </p>
            <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(finished / draft.exercises.length) * 100}%` }} />
            </div>
          </div>
        )}
      </div>

      <AnimatePresence initial={false}>
        {draft.exercises.map((ex, i) => (
          <motion.div key={ex.name} className="scroll-mt-4" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.2 }}>
            <ExerciseCard workouts={workouts} draft={draft} exercise={ex}
              expanded={open === ex.name} onToggle={() => setOpen(open === ex.name ? null : ex.name)}
              nextName={nextExercise(draft.exercises, i)?.name}
              onNext={logging ? () => moveTo(nextExercise(draft.exercises, i)?.name ?? null) : undefined} onTick={logging ? onTick : undefined}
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
              <Plus aria-hidden className="size-4 text-primary" />{n}
            </motion.button>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(custom) }}>
          <Input className="h-11 rounded-full border-0 bg-card px-4 dark:bg-card" placeholder="Or type your own"
            aria-label="Custom exercise name" maxLength={60} value={custom} onChange={(e) => setCustom(e.target.value)} />
          <Button type="submit" variant="secondary" className="h-11 rounded-full px-5">Add</Button>
        </form>
      </section>

      <textarea aria-label="Workout note" placeholder="Workout note (optional)" rows={2} maxLength={500} value={draft.note ?? ''}
        onChange={(e) => update({ note: e.target.value })}
        className="w-full resize-none rounded-2xl bg-card px-4 py-3 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50" />

      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
      <Button ref={finishButton} className="h-13 w-full rounded-full text-base font-semibold shadow-lg shadow-primary/25" onClick={finish}>
        {logging ? 'Finish workout' : 'Save changes'}
      </Button>
      <div className="text-center">
        <ConfirmButton title={logging ? 'Discard this workout?' : 'Discard your changes?'} action="Discard" onConfirm={onCancel}
          description={logging ? 'What you typed will be lost.' : 'The saved workout stays as it was.'}>
          {logging ? 'Discard workout' : 'Cancel'}
        </ConfirmButton>
      </div>

      <AlertDialog open={!!review} onOpenChange={(open) => !open && setReview(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{unticked ? `${unticked} ${unticked === 1 ? 'set isn’t' : 'sets aren’t'} ticked` : 'Check before saving'}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-left">
                {unticked > 0 && <p>Did you do {unticked === 1 ? 'it' : 'them'}?</p>}
                {review && review.warnings.length > 0 && (
                  <ul className="list-disc space-y-1 pl-5">{review.warnings.slice(0, 5).map((w) => <li key={w}>{w}</li>)}</ul>
                )}
                {review && review.warnings.length > 5 && <p>And {review.warnings.length - 5} more.</p>}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-2">
            {unticked > 0 && review!.ticked > 0 && <Button className="h-11" onClick={() => save(true)}>Save ticked sets only</Button>}
            <Button variant={unticked > 0 && review!.ticked > 0 ? 'secondary' : 'default'} className="h-11" onClick={() => save(false)}>
              {unticked > 0 ? 'I did them all, save' : 'Save anyway'}
            </Button>
            <AlertDialogCancel className="h-11">Go back</AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
