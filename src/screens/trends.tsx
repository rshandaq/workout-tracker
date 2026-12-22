import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { ScreenTitle } from '@/components/screen-title'
import { Card, CardContent } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { prettyDate } from '@/lib/format'
import { ROUTINE_STYLE } from '@/lib/routine-style'
import { ROUTINES, trend, type Data, type Metric, type RoutineKey } from '@/lib/workouts'

const TITLES: Record<Metric, string> = { weight: 'Heaviest set', reps: 'Total reps', minutes: 'Minutes' }

export function TrendsScreen({ data }: { data: Data }) {
  return (
    <div className="space-y-3">
      <ScreenTitle eyebrow="Progress">Trends</ScreenTitle>
      {!data.workouts.length && (
        <p className="rounded-3xl bg-card p-8 text-center text-muted-foreground">Finish a workout to see your progress.</p>
      )}
      {(Object.keys(ROUTINES) as RoutineKey[]).flatMap((key) => {
        const names = new Set(data.workouts.filter((w) => w.routine === key).flatMap((w) => w.exercises.map((e) => e.name)))
        return [...names].map((name) => <TrendCard key={`${key}-${name}`} data={data} routine={key} name={name} />)
      })}
    </div>
  )
}

function TrendCard({ data, routine, name }: { data: Data; routine: RoutineKey; name: string }) {
  const { metric, points } = trend(data.workouts, name, data.unit)
  const latest = points[points.length - 1]
  if (!latest) return null

  const suffix = metric === 'weight' ? data.unit : metric === 'reps' ? 'reps' : 'min'
  const change = Math.round((latest.value - points[0].value) * 10) / 10
  const summary = points.length > 1
    ? `${change > 0 ? '▲ +' : change < 0 ? '▼ ' : ''}${change} ${suffix} since ${prettyDate(points[0].date)}`
    : 'Log it again to see a trend'
  const color = ROUTINE_STYLE[routine].color
  const fill = `fill-${routine}-${name.replace(/\W/g, '-')}`

  return (
    <Card className="rounded-3xl border-0 ring-0">
      <CardContent className="space-y-2">
        <div>
          <p className="text-sm font-semibold" style={{ color }}>{ROUTINES[routine].label} · {TITLES[metric]}</p>
          <h2 className="text-lg font-bold">{name}</h2>
        </div>
        <p className="text-3xl font-bold tabular-nums">
          {latest.value} <span className="text-base font-semibold text-muted-foreground">{suffix}</span>
        </p>
        <p className="text-sm text-muted-foreground">{summary}</p>
        {points.length > 1 && <ChartContainer config={{ value: { label: suffix, color } }} className="h-36 w-full">
          <AreaChart accessibilityLayer data={points} margin={{ top: 8, right: 12, left: 0 }}>
            <defs>
              <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickFormatter={prettyDate} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis width={36} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, items) => prettyDate(items[0].payload.date)} />} />
            <Area dataKey="value" type="monotone" stroke="var(--color-value)" strokeWidth={2} fill={`url(#${fill})`}
              dot={{ r: 4, fill: 'var(--color-value)', stroke: 'var(--card)', strokeWidth: 2 }} />
          </AreaChart>
        </ChartContainer>}
      </CardContent>
    </Card>
  )
}
