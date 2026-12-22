import { motion } from 'motion/react'
import { RoutineIcon } from '@/components/routine-icon'
import { ScreenTitle } from '@/components/screen-title'
import { Card, CardContent } from '@/components/ui/card'
import { Spotlight } from '@/components/ui/spotlight-new'
import { WorkoutEditor } from '@/components/workout-editor'
import { prettyDate, today } from '@/lib/format'
import { unlockSound } from '@/lib/rest'
import { ROUTINE_STYLE } from '@/lib/routine-style'
import type { SetData } from '@/lib/use-data'
import { useWakeLock } from '@/lib/use-wake-lock'
import { byDate, DEFAULT_REST, ROUTINES, startDraft, weekOf, type Data, type RoutineKey, type Workout } from '@/lib/workouts'

type Props = { data: Data; setData: SetData; onFinish: (workout: Workout) => void }

export function LogScreen({ data, setData, onFinish }: Props) {
  useWakeLock(!!data.draft)
  if (!data.draft) return <Home data={data} setData={setData} />

  return (
    <WorkoutEditor mode="log" workouts={data.workouts} draft={data.draft}
        onChange={(draft) => setData((d) => ({ ...d, draft }))}
        onTick={() => { unlockSound(); setData((d) => ({ ...d, restEnd: Date.now() + (d.restSeconds ?? DEFAULT_REST) * 1000 })) }}
        onCancel={() => setData((d) => ({ ...d, draft: null, restEnd: undefined }))}
        onSave={(workout) => {
          setData((d) => ({ ...d, workouts: [...d.workouts, workout], draft: null, restEnd: undefined }))
          onFinish(workout)
        }} />
  )
}

function Home({ data, setData }: { data: Data; setData: SetData }) {
  const start = (routine: RoutineKey) =>
    setData((d) => ({ ...d, restEnd: undefined, draft: startDraft(d.workouts, routine, d.unit, today(), Date.now()) }))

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
