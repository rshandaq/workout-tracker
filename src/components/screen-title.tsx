import type { ReactNode } from 'react'

/** iOS-style large title with a small line above it. */
export function ScreenTitle({ eyebrow, children }: { eyebrow?: ReactNode; children: ReactNode }) {
  return (
    <header className="pt-2 pb-1">
      {eyebrow && <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{eyebrow}</p>}
      <h1 className="text-[2.125rem] leading-tight font-bold tracking-tight">{children}</h1>
    </header>
  )
}
