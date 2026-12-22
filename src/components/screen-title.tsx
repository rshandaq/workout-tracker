import { useEffect, useRef, type ReactNode } from 'react'

let opened = false

/** iOS-style large title with a small line above it. */
export function ScreenTitle({ eyebrow, children }: { eyebrow?: ReactNode; children: ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null)
  // Tells screen readers that the screen changed. Not needed when the app first opens.
  useEffect(() => {
    if (opened) title.current?.focus({ preventScroll: true })
    opened = true
  }, [])
  return (
    <header className="pt-2 pb-1">
      {eyebrow && <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{eyebrow}</p>}
      <h1 ref={title} tabIndex={-1} className="text-[2.125rem] leading-tight font-bold tracking-tight outline-none">{children}</h1>
    </header>
  )
}
