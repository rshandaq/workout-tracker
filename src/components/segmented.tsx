import { motion } from 'motion/react'
import { useId } from 'react'

type Props<T extends string> = {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** Segmented control with a sliding highlight (the Aceternity animated-tabs pattern). */
export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  const id = useId()
  return (
    <div role="group" aria-label={label} className="flex rounded-xl bg-secondary p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className="relative h-10 flex-1 text-sm font-semibold">
          {value === o.value && (
            <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-card shadow-sm dark:bg-neutral-600"
              transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}
