import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { chime } from '@/lib/rest'

export function RestTimer({ end, onChange }: { end: number; onChange: (end?: number) => void }) {
  const [now, setNow] = useState(Date.now)
  const change = useRef(onChange)
  change.current = onChange
  const left = Math.max(0, Math.ceil((end - now) / 1000))
  const over = now >= end

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(tick)
  }, [])

  useEffect(() => {
    if (!over) return
    // Stay quiet if the rest ended long ago, while the app was closed.
    if (Date.now() - end < 5000) chime()
    const hide = setTimeout(() => change.current(undefined), 5000)
    return () => clearTimeout(hide)
  }, [over, end])

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} role="group" aria-label="Rest timer"
      className="fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.5rem)] z-40 mx-auto flex w-[min(24rem,calc(100%-2rem))] items-center gap-2 rounded-full border bg-card/90 p-1.5 pl-5 shadow-lg shadow-black/15 backdrop-blur-xl">
      <span className="flex-1">
        <span className="block text-[0.6875rem] font-semibold text-muted-foreground">{over ? 'Rest over' : 'Rest'}</span>
        <span role="timer" className="block text-xl leading-tight font-bold tabular-nums">
          {over ? 'Go!' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
        </span>
      </span>
      <span className="sr-only" role="status">{over ? 'Rest over' : ''}</span>
      {!over && (
        <>
          <Button variant="secondary" className="h-11 rounded-full px-3" aria-label="15 seconds less" onClick={() => onChange(end - 15_000)}>−15</Button>
          <Button variant="secondary" className="h-11 rounded-full px-3" aria-label="15 seconds more" onClick={() => onChange(end + 15_000)}>+15</Button>
        </>
      )}
      <Button className="h-11 rounded-full px-4" onClick={() => onChange(undefined)}>{over ? 'OK' : 'Skip'}</Button>
    </motion.div>
  )
}
