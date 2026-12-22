import { useState } from 'react'
import { ScreenTitle } from '@/components/screen-title'
import { Segmented } from '@/components/segmented'
import { Consistency } from '@/components/progress/consistency'
import { ExerciseDetail } from '@/components/progress/exercise-detail'
import { ExerciseList } from '@/components/progress/exercise-list'
import { Insights } from '@/components/progress/insights'
import { Muscles } from '@/components/progress/muscles'
import { Overview } from '@/components/progress/overview'
import { Records } from '@/components/progress/records'
import { VolumeChart } from '@/components/progress/volume-chart'
import { today } from '@/lib/format'
import { addDays, histories } from '@/lib/progress'
import type { SetData } from '@/lib/use-data'
import type { Data } from '@/lib/workouts'

const RANGES = { '4w': { label: '4 weeks', weeks: 4 }, '3m': { label: '3 months', weeks: 13 }, '1y': { label: '1 year', weeks: 52 } }
type Range = keyof typeof RANGES

export function TrendsScreen({ data, setData }: { data: Data; setData: SetData }) {
  const [range, setRange] = useState<Range>('3m')
  const [selected, setSelected] = useState<string | null>(null)
  const now = today()
  const { weeks } = RANGES[range]
  const after = addDays(now, -7 * weeks)
  const all = histories(data.workouts, data.unit)
  const exercise = all.find((h) => h.key === selected)

  const picker = (
    <Segmented label="Time range" value={range} onChange={setRange}
      options={(Object.keys(RANGES) as Range[]).map((value) => ({ value, label: RANGES[value].label }))} />
  )

  if (exercise) {
    return (
      <div className="space-y-3">
        <ExerciseDetail history={exercise} unit={data.unit} after={after} picker={picker} goal={data.goals?.[exercise.key]}
          onGoal={(goal) => setData((d) => {
            const { [exercise.key]: _old, ...goals } = d.goals ?? {}
            return { ...d, goals: goal ? { ...goals, [exercise.key]: goal } : goals }
          })}
          onBack={() => { setSelected(null); window.scrollTo(0, 0) }} />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <ScreenTitle eyebrow="Progress">Trends</ScreenTitle>
      {!data.workouts.length ? (
        <p className="rounded-3xl bg-card p-8 text-center text-muted-foreground">Finish a workout to see your progress.</p>
      ) : (
        <>
          <Insights workouts={data.workouts} unit={data.unit} today={now} />
          {picker}
          <Overview workouts={data.workouts} unit={data.unit} today={now} weeks={weeks} />
          <Consistency workouts={data.workouts} today={now} />
          <VolumeChart workouts={data.workouts} unit={data.unit} today={now} weeks={weeks} />
          <Muscles workouts={data.workouts} today={now} />
          <Records histories={all} unit={data.unit} after={after} />
          <ExerciseList histories={all} unit={data.unit} after={after}
            onSelect={(key) => { setSelected(key); window.scrollTo(0, 0) }} />
        </>
      )}
    </div>
  )
}
