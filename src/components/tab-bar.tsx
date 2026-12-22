import { ChartLine, Dumbbell, History, Settings } from 'lucide-react'
import { motion } from 'motion/react'

const TABS = [
  { key: 'log', label: 'Workout', icon: Dumbbell },
  { key: 'history', label: 'History', icon: History },
  { key: 'trends', label: 'Trends', icon: ChartLine },
  { key: 'settings', label: 'Settings', icon: Settings },
] as const

export type Tab = (typeof TABS)[number]['key']

/** Floating frosted tab bar. */
export function TabBar({ tab, onSelect, alert }: { tab: Tab; onSelect: (tab: Tab) => void; alert?: boolean }) {
  return (
    <nav className="fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex w-[min(24rem,calc(100%-2rem))] rounded-full border bg-card/75 p-1 shadow-lg shadow-black/10 backdrop-blur-xl">
      {TABS.map(({ key, label, icon: Icon }) => (
        <button key={key} onClick={() => onSelect(key)} aria-current={tab === key ? 'page' : undefined}
          className="relative flex h-13 flex-1 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold text-muted-foreground aria-[current=page]:text-primary">
          {tab === key && (
            <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-primary/12"
              transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }} />
          )}
          <Icon className="relative size-5" />
          <span className="relative">{label}</span>
          {alert && key === 'settings' && (
            <span className="absolute top-1.5 right-1/2 mr-[-1rem] size-2.5 rounded-full bg-destructive">
              <span className="sr-only">Syncing needs attention</span>
            </span>
          )}
        </button>
      ))}
    </nav>
  )
}
