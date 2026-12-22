import { useState, type ChangeEvent, type ReactNode } from 'react'
import { ConfirmButton } from '@/components/confirm-button'
import { Panel } from '@/components/progress/panel'
import { ScreenTitle } from '@/components/screen-title'
import { Segmented } from '@/components/segmented'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { downloadJson } from '@/lib/format'
import { clearAside, readAside, type SetData } from '@/lib/use-data'
import { DEFAULT_REST, restore, salvage, type Data, type Unit } from '@/lib/workouts'

const REST = ['60', '90', '120', '180']

export function SettingsScreen({ data, setData, children }: { data: Data; setData: SetData; children?: ReactNode }) {
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<{ data: Data; bad: number } | null>(null)
  const [aside, setAside] = useState(readAside)

  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    setMessage('')
    setPending(null)
    try {
      const next = salvage(JSON.parse((await e.target.files?.[0]?.text()) ?? ''))
      if (!next.data.workouts.length) throw new Error('empty')
      setPending({ data: next.data, bad: next.bad.length })
    } catch {
      setMessage('No workouts could be read from that file.')
    }
  }

  return (
    <div className="space-y-3">
      <ScreenTitle eyebrow="Workouts">Settings</ScreenTitle>
      {children}
      <Panel title="Weight unit">
        <Segmented label="Weight unit" value={data.unit}
          options={[{ value: 'lb', label: 'Pounds' }, { value: 'kg', label: 'Kilograms' }]}
          onChange={(unit: Unit) => setData((d) => ({ ...d, unit }))} />
      </Panel>
      <Panel title="Rest timer" note="Starts when you tick off a set.">
        <Segmented label="Rest time" value={String(data.restSeconds ?? DEFAULT_REST)}
          options={REST.map((value) => ({ value, label: `${Math.floor(Number(value) / 60)}:${String(Number(value) % 60).padStart(2, '0')}` }))}
          onChange={(value) => setData((d) => ({ ...d, restSeconds: Number(value) }))} />
      </Panel>
      <Panel title="Backup" note="A file with all your workouts and goals. Goals and settings don’t sync, so they stay on this device.">
        <Button variant="secondary" className="h-11 w-full"
          onClick={() => downloadJson('workouts', { unit: data.unit, workouts: data.workouts, goals: data.goals })}>
          Download backup
        </Button>
        <label className="block space-y-2 text-sm text-muted-foreground">
          <span>Restore from a backup</span>
          <Input type="file" className="h-11" accept=".json,application/json" onChange={read} />
        </label>
        {pending && (
          <ConfirmButton title="Restore this backup?" action="Restore"
            description={`Adds any of its ${pending.data.workouts.length} workouts that are missing here.${pending.bad ? ` ${pending.bad} could not be read and will be skipped.` : ''}`}
            onConfirm={() => {
              setData((d) => ({ ...restore(d, pending.data.workouts), goals: { ...pending.data.goals, ...d.goals } }))
              setPending(null)
              setMessage('Backup restored.')
            }}>
            Restore this backup
          </ConfirmButton>
        )}
        {message && <p role="status" className="text-sm font-semibold">{message}</p>}
      </Panel>
      {aside.length > 0 && (
        <Panel title="Unreadable entries" note="These could not be read, so they were set aside instead of being deleted.">
          <Button variant="secondary" className="h-11 w-full" onClick={() => downloadJson('unreadable', aside)}>
            Download {aside.length} {aside.length === 1 ? 'entry' : 'entries'}
          </Button>
          <ConfirmButton title="Delete these entries?" description="Download them first if you may need them. This cannot be undone." action="Delete"
            onConfirm={() => { clearAside(); setAside([]) }}>
            Delete them
          </ConfirmButton>
        </Panel>
      )}
    </div>
  )
}
