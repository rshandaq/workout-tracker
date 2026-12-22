import { Target } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Panel } from './panel'

type Props = { label: string; unit: string; best: number; goal: number | null; onSave: (value: number | null) => void }

export function GoalPanel({ label, unit, best, goal, onSave }: Props) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const open = () => { setText(goal ? String(goal) : ''); setEditing(true) }

  if (editing) {
    return (
      <Panel title="Goal" note={`${label}. Your best so far is ${best} ${unit}.`}>
        <form className="flex gap-2" onSubmit={(e) => {
          e.preventDefault()
          if (Number(text) > 0) { onSave(Number(text)); setEditing(false) }
        }}>
          <Input type="number" inputMode="decimal" min="1" step="any" required autoFocus aria-label={`Goal in ${unit}`} value={text}
            onChange={(e) => setText(e.target.value)} className="h-11 rounded-xl border-0 bg-secondary dark:bg-secondary" />
          <Button type="submit" className="h-11 rounded-full px-5">Save</Button>
        </form>
        <div className="flex justify-between">
          <Button variant="ghost" className="h-11" onClick={() => setEditing(false)}>Cancel</Button>
          {goal && <Button variant="ghost" className="h-11 text-destructive" onClick={() => { onSave(null); setEditing(false) }}>Remove goal</Button>}
        </div>
      </Panel>
    )
  }
  if (!goal) return <Button variant="secondary" className="h-12 w-full rounded-full" onClick={open}><Target /> Set a goal</Button>

  const percent = Math.min(100, Math.floor((best / goal) * 100))
  return (
    <Panel title={percent === 100 ? 'Goal reached' : 'Goal'} note={label}>
      <div role="progressbar" aria-label="Progress to goal" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}
        className="h-3 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold tabular-nums">{best} of {goal} {unit}</p>
        <Button variant="ghost" className="h-11" onClick={open}>Change</Button>
      </div>
    </Panel>
  )
}
