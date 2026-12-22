import { Check, ChevronDown, Minus, Plus, Sparkles, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { describeExercise, prettyDate } from '@/lib/format'
import { completeExercise, exerciseProgress, lastEntry, suggest, weightStep, type Draft, type DraftExercise, type DraftSet, type Workout } from '@/lib/workouts'

const FIELD = 'h-12 rounded-xl border-0 bg-secondary px-1 text-center text-lg font-semibold tabular-nums dark:bg-secondary'
const ROW = 'grid grid-cols-[2.75rem_1fr_1fr_2.75rem] items-center gap-1.5'

type Props = {
  workouts: Workout[]
  draft: Draft
  exercise: DraftExercise
  /** Only one exercise is open at a time while logging. */
  expanded: boolean
  onToggle: () => void
  /** Moves on to the next exercise. Missing when editing a saved workout. */
  onNext?: () => void
  nextName?: string
  onChange: (next: DraftExercise) => void
  onRemove: () => void
  /** Called when a working set is ticked. */
  onTick?: () => void
}

export function ExerciseCard({ workouts, draft, exercise, expanded, onToggle, onNext, nextName, onChange, onRemove, onTick }: Props) {
  const { name, sets } = exercise
  const last = lastEntry(workouts.filter((w) => w.id !== draft.id && w.date <= draft.date), name)
  const [chosen, setChosen] = useState<number | null>(null)
  const [noting, setNoting] = useState(!!exercise.note)
  const logging = !!onTick
  const progress = exerciseProgress(exercise)
  const complete = logging && progress.complete
  const status = !sets ? (Number(exercise.minutes) > 0 ? `${exercise.minutes} min` : 'Not started')
    : logging && progress.done ? `${progress.done} of ${progress.total} ${progress.total === 1 ? 'set' : 'sets'} done`
      : `${progress.total || sets.length} ${(progress.total || sets.length) === 1 ? 'set' : 'sets'}`
  // Follow the workout: the next unticked set is open unless another was tapped.
  const next = sets?.findIndex((s) => !s.done) ?? -1
  const open = chosen !== null && chosen < (sets?.length ?? 0) ? chosen : logging ? next : -1

  const setSets = (list: DraftSet[]) => onChange({ ...exercise, sets: list })
  const patch = (i: number, changes: Partial<DraftSet>) => setSets(sets!.map((s, j) => (j === i ? { ...s, ...changes } : s)))
  const nudge = (i: number, field: 'weight' | 'reps', by: number) =>
    patch(i, { [field]: String(Math.max(0, Math.round(((Number(sets![i][field]) || 0) + by) * 10) / 10)) })

  const tick = (i: number) => {
    const done = !sets![i].done
    patch(i, { done })
    setChosen(null)
    if (done && !sets![i].warmup) onTick?.()
  }

  const finish = () => {
    if (sets && !progress.complete) {
      onChange(completeExercise(exercise))
      onTick?.()
    }
    onNext?.()
  }

  const tip = logging && last && sets?.some((s) => !s.done && !s.warmup) ? suggest(last, last.unit, draft.unit, draft.routine) : null
  const tipUsed = tip && sets!.every((s) => s.done || s.warmup || (Number(s.weight) === tip.weight && Number(s.reps) === tip.reps))
  const useTip = () => setSets(sets!.map((s) => (s.done || s.warmup ? s : { ...s, weight: tip!.weight ? String(tip!.weight) : '', reps: String(tip!.reps) })))

  return (
    <Card className="rounded-3xl border-0 ring-0">
      <CardContent>
        <h2>
          <button type="button" data-exercise={name} aria-expanded={expanded} onClick={onToggle}
            className="flex min-h-11 w-full scroll-mt-8 items-center gap-3 text-left">
            {logging && (
              <span aria-hidden className={`flex size-7 shrink-0 items-center justify-center rounded-full ${complete ? 'bg-[var(--legs)] text-white' : 'border-2'}`}>
                {complete && <Check className="size-4" strokeWidth={3.5} />}
              </span>
            )}
            <span className="flex-1">
              <span className="block text-lg leading-tight font-bold">{name}</span>
              <span className="block text-sm text-muted-foreground">{complete && <span className="sr-only">Finished, </span>}{status}</span>
            </span>
            <ChevronDown aria-hidden className={`size-5 shrink-0 text-muted-foreground transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </h2>
        <AnimatePresence initial={false}>
        {expanded && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }} className="-mx-1 overflow-hidden px-1">
        <div className="space-y-3 pt-2 pb-1">
        <div className="flex items-center justify-between gap-2">
          <div>
            {last && (
              <p className="text-sm text-muted-foreground">
                {prettyDate(last.date)}: {describeExercise({ ...last, sets: last.sets?.filter((s) => !s.warmup) }, last.unit, draft.unit)}
              </p>
            )}
            {last?.note && <p className="text-sm text-muted-foreground italic">“{last.note}”</p>}
          </div>
          <Button variant="ghost" className="size-11 shrink-0 rounded-full text-muted-foreground" aria-label={`Remove ${name}`} onClick={onRemove}>
            <X className="size-5" />
          </Button>
        </div>

        {tip && !tipUsed && (
          <button type="button" onClick={useTip}
            className="flex min-h-11 w-full items-center gap-2 rounded-2xl bg-primary/10 px-3 py-2 text-left text-sm">
            <Sparkles aria-hidden className="size-4 shrink-0 text-primary" />
            <span className="flex-1">
              <span className="font-semibold">Try {tip.weight ? `${tip.weight} ${draft.unit} × ` : ''}{tip.reps}{tip.weight ? '' : ' reps'}</span>
              <span className="block text-xs text-muted-foreground">{tip.why}</span>
            </span>
            <span className="font-semibold text-primary">Use</span>
          </button>
        )}

        {sets ? (
          <>
            <div aria-hidden className={`${ROW} text-center text-xs font-semibold text-muted-foreground uppercase`}>
              <span>Set</span><span>{draft.unit}</span><span>Reps</span><span>{logging && 'Done'}</span>
            </div>
            {sets.map((set, i) => {
              const number = sets.slice(0, i + 1).filter((s) => !s.warmup).length
              const label = set.warmup ? 'Warm-up set' : `Set ${number}`
              return (
                <div key={i} className={`space-y-2 rounded-2xl ${open === i ? 'bg-primary/5 ring-4 ring-primary/5' : ''}`}>
                  <div className={ROW}>
                    <button type="button" aria-expanded={open === i} aria-label={`${label} options`}
                      onClick={() => setChosen(open === i ? sets.length : i)}
                      className="h-12 rounded-xl text-sm font-bold text-muted-foreground">
                      {set.warmup ? 'W' : number}
                    </button>
                    <Input type="number" inputMode="decimal" min="0" step="any" className={FIELD} value={set.weight} placeholder="–"
                      aria-label={`${label} weight (${draft.unit})`} onChange={(e) => patch(i, { weight: e.target.value })} />
                    <Input type="number" inputMode="numeric" min="0" className={FIELD} value={set.reps} placeholder="–"
                      aria-label={`${label} reps`} onChange={(e) => patch(i, { reps: e.target.value })} />
                    {logging && (
                      <button type="button" aria-pressed={!!set.done} aria-label={`${label} done`} disabled={!(Number(set.reps) > 0)}
                        onClick={() => tick(i)}
                        className="flex h-12 items-center justify-center rounded-xl bg-secondary text-muted-foreground transition-colors disabled:opacity-40 aria-pressed:bg-[var(--legs)] aria-pressed:text-white">
                        <Check className="size-6" strokeWidth={3} />
                      </button>
                    )}
                  </div>
                  {open === i && (
                    <div className="space-y-1 pb-1">
                      <div className="grid grid-cols-2 gap-2">
                        <Stepper label={`${weightStep(draft.unit)} ${draft.unit}`} onStep={(sign) => nudge(i, 'weight', sign * weightStep(draft.unit))} />
                        <Stepper label="1 rep" onStep={(sign) => nudge(i, 'reps', sign)} />
                      </div>
                      <div className="flex justify-between">
                        <Button variant="ghost" className="h-11" aria-pressed={!!set.warmup} onClick={() => patch(i, { warmup: !set.warmup || undefined })}>
                          {set.warmup ? 'Make a working set' : 'Make a warm-up'}
                        </Button>
                        <Button variant="ghost" className="h-11 text-destructive"
                          onClick={() => { setSets(sets.filter((_, j) => j !== i)); setChosen(null) }}>
                          Remove set
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </>
        ) : (
          <label className="flex items-center gap-3">
            <Input type="number" inputMode="numeric" min="0" className={FIELD} placeholder="–" aria-label={`${name} minutes`}
              value={exercise.minutes} onChange={(e) => onChange({ ...exercise, minutes: e.target.value })} />
            <span className="text-sm font-semibold text-muted-foreground">minutes</span>
          </label>
        )}

        {noting && (
          <Input className="h-11 rounded-xl border-0 bg-secondary dark:bg-secondary" placeholder="Seat height, how it felt…" maxLength={300}
            aria-label={`Note for ${name}`} value={exercise.note ?? ''} onChange={(e) => onChange({ ...exercise, note: e.target.value })} />
        )}
        <div className="flex gap-2">
          {sets && (
            <Button variant="secondary" className="h-11 flex-1 rounded-full"
              onClick={() => {
                const { weight = '', reps = '' } = sets.at(-1) ?? {}
                setSets([...sets, { weight, reps, done: !logging }])
                setChosen(null)
              }}>
              <Plus /> Add set
            </Button>
          )}
          {!noting && <Button variant="secondary" className="h-11 flex-1 rounded-full" onClick={() => setNoting(true)}>Add note</Button>}
        </div>
        {onNext && (
          <div>
            <Button className="h-12 w-full rounded-full text-base font-semibold" disabled={sets ? !progress.total : !progress.complete} onClick={finish}>
              {progress.complete ? (nextName ? `Next: ${nextName}` : 'Done') : <><Check /> Complete exercise</>}
            </Button>
            {sets && progress.done > 0 && !progress.complete && (
              <Button variant="ghost" className="h-11 w-full" onClick={onNext}>Skip the remaining {progress.total - progress.done === 1 ? 'set' : 'sets'}</Button>
            )}
          </div>
        )}
        </div>
        </motion.div>
        )}
        </AnimatePresence>
      </CardContent>
    </Card>
  )
}

function Stepper({ label, onStep }: { label: string; onStep: (sign: 1 | -1) => void }) {
  return (
    <div className="flex items-center justify-between rounded-full bg-secondary">
      <button type="button" aria-label={`Minus ${label}`} onClick={() => onStep(-1)} className="flex size-11 items-center justify-center">
        <Minus className="size-5" />
      </button>
      <span aria-hidden className="text-xs font-semibold text-muted-foreground">{label}</span>
      <button type="button" aria-label={`Plus ${label}`} onClick={() => onStep(1)} className="flex size-11 items-center justify-center">
        <Plus className="size-5" />
      </button>
    </div>
  )
}
