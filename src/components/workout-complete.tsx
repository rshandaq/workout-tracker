import { Check, Trophy } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Dialog } from 'radix-ui'
import { BackgroundGradient } from '@/components/ui/background-gradient'
import { Button } from '@/components/ui/button'
import { histories } from '@/lib/progress'
import { ROUTINES, summarize, type Workout } from '@/lib/workouts'

export function WorkoutComplete({ workout, all, onDone }: { workout: Workout | null; all: Workout[]; onDone: () => void }) {
  const reduce = useReducedMotion()
  if (!workout) return null
  const totals = summarize(workout)
  const records = histories(all, workout.unit)
    .filter((h) => h.sessions.some((s) => s.id === workout.id && s.record))
    .map((h) => h.name)
  const stats: [string, string][] = workout.routine === 'recovery'
    ? [[String(totals.exercises), 'Activities'], [String(totals.minutes), 'Minutes']]
    : [[String(totals.exercises), 'Exercises'], [String(totals.sets), 'Sets'],
       [totals.volume.toLocaleString(), `Volume (${workout.unit})`]]

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onDone()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(22rem,calc(100%-2.5rem))] -translate-x-1/2 -translate-y-1/2 outline-none">
          <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', bounce: 0.35, duration: 0.6 }}>
            <BackgroundGradient animate={!reduce} className="rounded-[1.4rem] bg-card p-6 text-center">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.55, delay: 0.15 }}
                className="mx-auto mb-3 flex size-16 items-center justify-center rounded-full bg-[var(--legs)] text-white">
                <Check className="size-9" strokeWidth={3} />
              </motion.div>
              <Dialog.Title className="text-2xl font-bold">Workout complete</Dialog.Title>
              <Dialog.Description className="text-muted-foreground">{ROUTINES[workout.routine].label} day, saved.</Dialog.Description>
              <dl className="my-5 flex justify-center gap-6">
                {stats.map(([value, label]) => (
                  <div key={label} className="flex flex-col-reverse">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-2xl font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              {records.length > 0 && (
                <p className="mb-4 flex items-center justify-center gap-2 text-sm font-semibold">
                  <Trophy aria-hidden className="size-4 shrink-0" /> New record: {records.join(', ')}
                </p>
              )}
              <Button className="h-12 w-full rounded-full text-base font-semibold" onClick={onDone}>Done</Button>
            </BackgroundGradient>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
