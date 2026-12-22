import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

export function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Card className="rounded-3xl border-0 ring-0">
      <CardContent className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {note && <p className="text-xs text-muted-foreground">{note}</p>}
        </div>
        {children}
      </CardContent>
    </Card>
  )
}
