import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { prettyDate, shortDate } from '@/lib/format'
import { weeklyVolume } from '@/lib/progress'
import type { Unit, Workout } from '@/lib/workouts'
import { compact } from './format'
import { Panel } from './panel'

const CONFIG = {
  push: { label: 'Push', color: 'var(--push)' },
  pull: { label: 'Pull', color: 'var(--pull)' },
  legs: { label: 'Legs', color: 'var(--legs)' },
}

export function VolumeChart({ workouts, unit, today, weeks }: { workouts: Workout[]; unit: Unit; today: string; weeks: number }) {
  const rows = weeklyVolume(workouts, unit, today, weeks)
  return (
    <Panel title="Weekly volume" note={`Weight × reps in ${unit}. Bodyweight sets are not counted.`}>
      <ChartContainer config={CONFIG} className="h-52 w-full">
        <BarChart accessibilityLayer data={rows} margin={{ top: 8, right: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="week" tickFormatter={shortDate} tickLine={false} axisLine={false} minTickGap={28} />
          <YAxis width={44} tickLine={false} axisLine={false} tickFormatter={compact} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, items) => `Week of ${prettyDate(items[0].payload.week)}`} />} />
          <ChartLegend content={<ChartLegendContent />} />
          {(['push', 'pull', 'legs'] as const).map((key) => (
            <Bar key={key} dataKey={key} stackId="volume" fill={`var(--color-${key})`} stroke="var(--card)" strokeWidth={1}
              radius={2} maxBarSize={28} />
          ))}
        </BarChart>
      </ChartContainer>
      <table className="sr-only">
        <caption>Weekly volume in {unit}</caption>
        <thead><tr><th>Week of</th><th>Push</th><th>Pull</th><th>Legs</th></tr></thead>
        <tbody>
          {rows.map((r) => <tr key={r.week}><th>{prettyDate(r.week)}</th><td>{r.push}</td><td>{r.pull}</td><td>{r.legs}</td></tr>)}
        </tbody>
      </table>
    </Panel>
  )
}
