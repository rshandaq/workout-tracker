import { Trophy } from 'lucide-react'
import { prettyDate } from '@/lib/format'
import { score, type History } from '@/lib/progress'
import type { Unit } from '@/lib/workouts'
import { suffix } from './format'
import { Panel } from './panel'

export function Records({ histories, unit, after }: { histories: History[]; unit: Unit; after: string }) {
  const records = histories
    .flatMap((h) => h.sessions.filter((s) => s.record && s.date > after).map((s) => ({ h, s })))
    .sort((a, b) => b.s.date.localeCompare(a.s.date))

  return (
    <Panel title="Personal records" note={`${records.length} set in this period. Counted from your fourth session, for a gain of 1% or more.`}>
      {!records.length && <p className="text-sm text-muted-foreground">Beat a previous best and it shows up here.</p>}
      <ul className="divide-y">
        {records.slice(0, 5).map(({ h, s }) => (
          <li key={`${h.key}-${s.id}`} className="flex items-center gap-3 py-2">
            <Trophy aria-hidden className="size-4 shrink-0" style={{ color: `var(--${s.routine})` }} />
            <span className="flex-1">
              <span className="block text-sm font-semibold">{h.name}</span>
              <span className="block text-xs text-muted-foreground">{prettyDate(s.date)}</span>
            </span>
            <span className="text-sm font-bold tabular-nums">
              {score(s, h.kind)} {suffix(h.kind, unit)}{h.kind === 'weight' && <span className="font-normal text-muted-foreground"> est. max</span>}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
