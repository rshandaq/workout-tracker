import { Trash2 } from 'lucide-react'
import { Fragment, useState, type ChangeEvent, type ReactNode } from 'react'
import { ConfirmButton } from '@/components/confirm-button'
import { RoutineIcon } from '@/components/routine-icon'
import { ScreenTitle } from '@/components/screen-title'
import { Segmented } from '@/components/segmented'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { describeExercise, prettyDate, today } from '@/lib/format'
import type { SetData } from '@/lib/use-data'
import { byDate, isValidData, restore, ROUTINES, type Data, type Unit } from '@/lib/workouts'

export function HistoryScreen({ data, setData, children }: { data: Data; setData: SetData; children?: ReactNode }) {
  const workouts = [...data.workouts].sort(byDate).reverse()
  const month = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-3">
      <ScreenTitle eyebrow={`${workouts.length} saved`}>History</ScreenTitle>
      {!workouts.length && (
        <p className="rounded-3xl bg-card p-8 text-center text-muted-foreground">Your finished workouts will appear here.</p>
      )}
      {workouts.map((w, i) => (
        <Fragment key={w.id}>
          {(i === 0 || month(w.date) !== month(workouts[i - 1].date)) && <h2 className="pt-2 text-xl font-bold">{month(w.date)}</h2>}
          <Card className="rounded-3xl border-0 ring-0">
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <RoutineIcon routine={w.routine} />
                <div className="flex-1">
                  <h3 className="font-bold">{ROUTINES[w.routine].label}</h3>
                  <p className="text-sm text-muted-foreground">{prettyDate(w.date)}</p>
                </div>
                <ConfirmButton title="Delete this workout?" description="This cannot be undone." action="Delete"
                  onConfirm={() => setData((d) => ({
                    ...d,
                    workouts: d.workouts.filter((x) => x.id !== w.id),
                    deleted: [...(d.deleted ?? []), w.id],
                    revived: d.revived?.filter((id) => id !== w.id),
                  }))}>
                  <Trash2 aria-hidden /><span className="sr-only">Delete</span>
                </ConfirmButton>
              </div>
              <ul className="divide-y text-sm">
                {w.exercises.map((ex) => (
                  <li key={ex.name} className="py-2 last:pb-0">
                    <p className="font-semibold">{ex.name}</p>
                    <p className="text-muted-foreground tabular-nums">{describeExercise(ex, w.unit, data.unit)}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </Fragment>
      ))}
      <Settings data={data} setData={setData} />
      {children}
    </div>
  )
}

function Settings({ data, setData }: { data: Data; setData: SetData }) {
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<Pick<Data, 'unit' | 'workouts'> | null>(null)

  const download = () => {
    const blob = new Blob([JSON.stringify({ unit: data.unit, workouts: data.workouts }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `workouts-${today()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    setMessage('')
    setPending(null)
    try {
      const next: unknown = JSON.parse((await e.target.files?.[0]?.text()) ?? '')
      if (!isValidData(next)) throw new Error('invalid')
      setPending(next)
    } catch {
      setMessage('That file is not a valid backup.')
    }
  }

  return (
    <Card className="mt-6 rounded-3xl border-0 ring-0">
      <CardHeader><CardTitle>Settings</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <Segmented label="Weight unit" value={data.unit}
          options={[{ value: 'lb', label: 'Pounds' }, { value: 'kg', label: 'Kilograms' }]}
          onChange={(unit: Unit) => setData((d) => ({ ...d, unit }))} />
        <p className="text-sm text-muted-foreground">Workouts are saved only on this device. Download a backup now and then.</p>
        <Button variant="secondary" className="h-11 w-full" onClick={download}>Download backup</Button>
        <p className="text-sm text-muted-foreground">Restore from a backup:</p>
        <Input type="file" className="h-11" accept=".json,application/json" aria-label="Restore from backup" onChange={read} />
        {pending && (
          <ConfirmButton title="Restore this backup?" action="Restore"
            description={`Adds any of the ${pending.workouts.length} workouts in this backup that are missing here.`}
            onConfirm={() => { setData((d) => restore(d, pending.workouts)); setPending(null) }}>
            Restore this backup
          </ConfirmButton>
        )}
        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      </CardContent>
    </Card>
  )
}
