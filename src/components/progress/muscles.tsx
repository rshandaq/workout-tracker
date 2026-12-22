import { animate, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Segmented } from '@/components/segmented'
import { shortDate } from '@/lib/format'
import type { Group } from '@/lib/muscles'
import { addDays, muscleBalance } from '@/lib/progress'
import type { Workout } from '@/lib/workouts'
import { Panel } from './panel'

const RADIUS = 88
const PERIODS = [{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '91', label: '3 months' }]

// The same colours as the routines that train each group, so they mean one thing across the app.
const COLOR: Record<Group, string> = {
  Chest: 'var(--push)', Shoulders: 'var(--push)', Arms: 'var(--push)', Core: 'var(--muted-foreground)', Legs: 'var(--legs)', Back: 'var(--pull)',
}
/** Arms are trained on two days: triceps with push, biceps with pull. */
const partColor = (group: Group, muscle: string) => (muscle === 'Biceps' ? 'var(--pull)' : COLOR[group])

/** Position of one of the six points, starting at the top and going clockwise. */
const at = (i: number, r: number) => {
  const angle = (i * Math.PI) / 3
  return { x: Math.sin(angle) * r, y: -Math.cos(angle) * r }
}

/** Glides from the values on screen to new ones, starting from zero when first seen. */
function useGlide(target: number[], ready: boolean) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(() => target.map(() => 0))
  const current = useRef(shown)
  const key = target.join()
  useEffect(() => {
    if (!ready) return
    const from = current.current
    const set = (t: number) => {
      current.current = target.map((v, i) => from[i] + (v - from[i]) * t)
      setShown(current.current)
    }
    if (reduce) return set(1)
    const motion = animate(0, 1, { duration: 0.6, ease: [0.16, 1, 0.3, 1], onUpdate: set })
    return () => motion.stop()
    // `key` stands for the contents of `target`.
  }, [key, ready, reduce])
  return shown
}

/** Even training makes a round shape; a neglected group shows as a dent. */
export function Muscles({ workouts, today }: { workouts: Workout[]; today: string }) {
  const [period, setPeriod] = useState('30')
  const days = Number(period)
  const { groups, unknown } = muscleBalance(workouts, addDays(today, -days), today, days / 7)
  const top = Math.max(...groups.map((g) => g.perWeek))
  const measure = days === 7 ? 'Total sets' : 'Average sets a week'
  const dates = `${shortDate(addDays(today, 1 - days))} – ${shortDate(today)}`
  const label = `Muscle balance, ${measure.toLowerCase()}: ${groups.map((g) => `${g.group} ${g.perWeek}`).join(', ')}`

  const stage = useRef<HTMLDivElement>(null)
  const seen = useInView(stage, { once: true, amount: 0.3 })
  const share = useGlide(groups.map((g) => (top ? g.perWeek / top : 0)), seen)
  const points = share.map((s, i) => at(i, s * RADIUS))

  const outline = points.map((p) => `${p.x},${p.y}`).join(' ')

  return (
    <Panel title="Muscle balance" note="The rounder the shape, the more even your training. Each exercise counts for its main muscle only.">
      <Segmented label="Muscle balance period" value={period} onChange={setPeriod} options={PERIODS} />
      <p className="text-sm font-semibold">{measure}, {dates}</p>
      <div ref={stage}>
        {!top ? <p className="py-6 text-center text-sm text-muted-foreground">No strength sets in this period.</p> : (
          <>
            <svg role="img" aria-label={label} viewBox="-166 -118 332 236" className="mx-auto mb-3 w-full max-w-88">
              <circle r={RADIUS} fill="var(--secondary)" fillOpacity={0.5} />
              {[1 / 3, 2 / 3, 1].map((f) => <circle key={f} r={RADIUS * f} fill="none" stroke="var(--border)" />)}
              {groups.map((g, i) => {
                const p = at(i, RADIUS)
                return <line key={g.group} x2={p.x} y2={p.y} stroke="var(--border)" />
              })}
              <polygon points={outline} fill="var(--primary)" fillOpacity={0.16} stroke="var(--primary)" strokeWidth={2.5} strokeLinejoin="round" />
              {groups.map((g, i) => {
                const text = at(i, RADIUS + 12)
                const dot = g.perWeek ? points[i] : at(i, RADIUS)
                return (
                  <g key={g.group}>
                    {/* An empty ring on the rim marks a group with no sets. */}
                    <circle cx={dot.x} cy={dot.y} r={5} strokeWidth={2} fill={g.perWeek ? 'var(--primary)' : 'var(--card)'}
                      stroke={g.perWeek ? 'var(--card)' : 'var(--muted-foreground)'} />
                    <text x={text.x} y={text.y + (i === 0 ? 0 : i === 3 ? 10 : 4)} textAnchor={i % 3 === 0 ? 'middle' : i < 3 ? 'start' : 'end'}
                      className={`text-[13px] font-semibold ${g.perWeek ? 'fill-foreground' : 'fill-muted-foreground'}`}>{g.group}</text>
                  </g>
                )
              })}
            </svg>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
              {groups.map((g, i) => ({ ...g, share: share[i] })).sort((a, b) => b.perWeek - a.perWeek).map((g) => (
                <div key={g.group} className="text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <dt className="font-semibold">{g.group}</dt>
                    <dd className="font-bold tabular-nums">{g.perWeek}</dd>
                  </div>
                  <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className="flex h-full" style={{ width: `${g.share * 100}%` }}>
                      {g.parts.map((p) => <span key={p.muscle} style={{ flexGrow: p.perWeek, background: partColor(g.group, p.muscle) }} />)}
                    </div>
                  </div>
                  {g.parts.length > 1 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {g.parts.map((p) => <span key={p.muscle} className="mr-2 inline-block">{p.muscle} {p.perWeek}</span>)}
                    </p>
                  )}
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">Bar colors match Push, Pull and Legs.</p>
          </>
        )}
      </div>
      {unknown.length > 0 && <p className="text-xs text-muted-foreground">Not counted, muscle unknown: {unknown.join(', ')}.</p>}
    </Panel>
  )
}
