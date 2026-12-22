import { Pencil, Search, Trash2 } from 'lucide-react'
import { Fragment, useDeferredValue, useState } from 'react'
import { RoutineIcon } from '@/components/routine-icon'
import { ScreenTitle } from '@/components/screen-title'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { WorkoutEditor } from '@/components/workout-editor'
import { describeExercise, prettyDate } from '@/lib/format'
import type { SetData } from '@/lib/use-data'
import { byDate, editDraft, ROUTINES, saveEdit, type Data, type Draft, type RoutineKey, type Workout } from '@/lib/workouts'

const PAGE = 20
const month = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

type Props = {
  data: Data
  setData: SetData
  editing: Draft | null
  setEditing: (draft: Draft | null) => void
  onDelete: (workout: Workout) => void
}

export function HistoryScreen({ data, setData, editing, setEditing, onDelete }: Props) {
  const [query, setQuery] = useState('')
  const [routine, setRoutine] = useState<RoutineKey | null>(null)
  const [limit, setLimit] = useState(PAGE)
  const words = useDeferredValue(query).toLowerCase().split(/\s+/).filter(Boolean)

  if (editing) {
    return (
      <WorkoutEditor mode="edit" workouts={data.workouts} draft={editing} onChange={setEditing} onCancel={() => setEditing(null)}
        onSave={(workout) => { setData((d) => saveEdit(d, workout, Date.now())); setEditing(null) }} />
    )
  }

  const found = data.workouts
    .filter((w) => !routine || w.routine === routine)
    .filter((w) => {
      if (!words.length) return true
      const text = [ROUTINES[w.routine].label, month(w.date), prettyDate(w.date), w.note, ...w.exercises.flatMap((e) => [e.name, e.note])].join(' ').toLowerCase()
      return words.every((word) => text.includes(word))
    })
    .sort(byDate).reverse()
  const shown = found.slice(0, limit)
  const filtered = !!routine || words.length > 0

  return (
    <div className="space-y-3">
      <ScreenTitle eyebrow={filtered ? `${found.length} of ${data.workouts.length}` : `${data.workouts.length} saved`}>History</ScreenTitle>
      {data.workouts.length > 0 && (
        <>
          <div className="relative">
            <Search aria-hidden className="absolute top-3 left-4 size-5 text-muted-foreground" />
            <Input type="search" aria-label="Search workouts" placeholder="Exercise, note or month" value={query}
              className="h-11 rounded-full border-0 bg-card pl-11 dark:bg-card"
              onChange={(e) => { setQuery(e.target.value); setLimit(PAGE) }} />
          </div>
          <div role="group" aria-label="Routine" className="flex flex-wrap gap-2">
            {(Object.keys(ROUTINES) as RoutineKey[]).map((key) => (
              <button key={key} type="button" aria-pressed={routine === key}
                onClick={() => { setRoutine(routine === key ? null : key); setLimit(PAGE) }}
                className="h-11 rounded-full bg-card px-4 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                {ROUTINES[key].label}
              </button>
            ))}
          </div>
        </>
      )}
      {!found.length && (
        <p className="rounded-3xl bg-card p-8 text-center text-muted-foreground">
          {filtered ? 'No workouts match.' : 'Your finished workouts will appear here.'}
        </p>
      )}
      {shown.map((w, i) => (
        <Fragment key={w.id}>
          {(i === 0 || month(w.date) !== month(shown[i - 1].date)) && <h2 className="pt-2 text-xl font-bold">{month(w.date)}</h2>}
          <Card className="rounded-3xl border-0 ring-0">
            <CardContent className="space-y-3">
              <div className="flex items-center gap-1">
                <RoutineIcon routine={w.routine} />
                <div className="ml-2 flex-1">
                  <h3 className="font-bold">{ROUTINES[w.routine].label}</h3>
                  <p className="text-sm text-muted-foreground">{prettyDate(w.date)}</p>
                </div>
                <Button variant="ghost" className="size-11 rounded-full" aria-label={`Edit ${ROUTINES[w.routine].label}, ${prettyDate(w.date)}`}
                  onClick={() => { setEditing(editDraft(w)); window.scrollTo(0, 0) }}>
                  <Pencil className="size-5" />
                </Button>
                <Button variant="ghost" className="size-11 rounded-full text-destructive"
                  aria-label={`Delete ${ROUTINES[w.routine].label}, ${prettyDate(w.date)}`} onClick={() => onDelete(w)}>
                  <Trash2 className="size-5" />
                </Button>
              </div>
              <ul className="divide-y text-sm">
                {w.exercises.map((ex, j) => (
                  <li key={j} className="py-2 last:pb-0">
                    <p className="font-semibold">{ex.name}</p>
                    <p className="text-muted-foreground tabular-nums">{describeExercise(ex, w.unit, data.unit)}</p>
                    {ex.note && <p className="text-muted-foreground italic">“{ex.note}”</p>}
                  </li>
                ))}
              </ul>
              {w.note && <p className="text-sm text-muted-foreground italic">“{w.note}”</p>}
            </CardContent>
          </Card>
        </Fragment>
      ))}
      {found.length > limit && (
        <Button variant="secondary" className="h-12 w-full rounded-full" onClick={() => setLimit(limit + PAGE)}>
          Show more ({found.length - limit} left)
        </Button>
      )}
    </div>
  )
}
