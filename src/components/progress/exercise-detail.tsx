import { ChevronLeft, Trophy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import { ScreenTitle } from '@/components/screen-title'
import { Segmented } from '@/components/segmented'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { prettyDate, shortDate } from '@/lib/format'
import { score, type History, type Session } from '@/lib/progress'
import { convert, type Goal, type Unit } from '@/lib/workouts'
import { suffix } from './format'
import { GoalPanel } from './goal'
import { Panel } from './panel'

type Metric = 'oneRm' | 'heaviest' | 'volume'
const METRICS: { value: Metric; label: string }[] = [
  { value: 'oneRm', label: 'Est. max' },
  { value: 'heaviest', label: 'Heaviest' },
  { value: 'volume', label: 'Volume' },
]

type Props = { history: History; unit: Unit; after: string; picker: ReactNode; onBack: () => void; goal?: Goal; onGoal: (goal: Goal | null) => void }

export function ExerciseDetail({ history, unit, after, picker, onBack, goal, onGoal }: Props) {
  const [metric, setMetric] = useState<Metric>('oneRm')
  const weighted = history.kind === 'weight'
  const value = (s: Session) => (weighted ? s[metric] : score(s, history.kind))
  const sessions = history.sessions.filter((s) => s.date > after)
  // Real time on the x axis, so a break from training looks like a break.
  const points = sessions.map((s) => ({ time: Date.parse(`${s.date}T12:00`), date: s.date, value: value(s), record: s.record }))
  const color = `var(--${history.routine})`
  const best = Math.max(0, ...history.sessions.map(value))
  const target = goal ? (weighted ? convert(goal.value, goal.unit, unit) : goal.value) : null
  const day = (time: number) => shortDate(new Date(time).toLocaleDateString('en-CA'))

  return (
    <>
      <button type="button" onClick={onBack} className="flex min-h-11 items-center gap-1 font-semibold text-primary">
        <ChevronLeft className="size-5" /> Trends
      </button>
      <ScreenTitle eyebrow={`All-time best ${best} ${suffix(history.kind, unit)}`}>{history.name}</ScreenTitle>
      {picker}
      {weighted && <Segmented label="Measure" value={metric} onChange={setMetric} options={METRICS} />}

      <Panel title={weighted ? METRICS.find((m) => m.value === metric)!.label : history.kind === 'reps' ? 'Most reps in a set' : 'Minutes'}
        note={weighted && metric === 'oneRm' ? 'Estimated from weight and reps. Larger dots are records.' : undefined}>
        {points.length < 2 ? (
          <p className="text-sm text-muted-foreground">Log this twice in the period to see a line.</p>
        ) : (
          <ChartContainer config={{ value: { label: suffix(history.kind, unit), color } }} className="h-56 w-full">
            <LineChart accessibilityLayer data={points} margin={{ top: 10, right: 12, left: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="time" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={day}
                tickLine={false} axisLine={false} minTickGap={32} />
              <YAxis width={40} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, items) => prettyDate(items[0].payload.date)} />} />
              {target && (!weighted || metric === 'oneRm') && (
                <ReferenceLine y={target} ifOverflow="extendDomain" stroke="var(--muted-foreground)" strokeDasharray="4 4"
                  label={{ value: 'Goal', position: 'insideTopLeft', fill: 'var(--muted-foreground)', fontSize: 12 }} />
              )}
              <Line dataKey="value" type="linear" stroke="var(--color-value)" strokeWidth={2} isAnimationActive={false}
                dot={({ key, cx, cy, payload }) => (
                  <circle key={key} cx={cx} cy={cy} r={metric === 'oneRm' && payload.record ? 6 : 3}
                    fill="var(--color-value)" stroke="var(--card)" strokeWidth={2} />
                )} />
            </LineChart>
          </ChartContainer>
        )}
      </Panel>

      {history.kind !== 'minutes' && (
        <GoalPanel label={weighted ? 'Estimated one-rep max' : 'Most reps in a set'} unit={suffix(history.kind, unit)} goal={target}
          best={Math.max(0, ...history.sessions.map((s) => score(s, history.kind)))}
          onSave={(value) => onGoal(value ? { value, unit } : null)} />
      )}

      <Panel title="Sessions">
        <ul className="divide-y">
          {[...sessions].reverse().map((s) => (
            <li key={s.id} className="flex items-center gap-2 py-2 text-sm">
              <span className="flex-1 font-semibold">{prettyDate(s.date)}</span>
              {s.record && (
                <span className="flex items-center gap-1 text-xs font-semibold">
                  <Trophy aria-hidden className="size-3.5" style={{ color }} /> Record
                </span>
              )}
              <span className="w-20 text-right font-bold tabular-nums">{value(s)} {suffix(history.kind, unit)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}
