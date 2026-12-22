import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import type { SyncStatus } from '@/lib/use-sync'

const TEXT: Record<SyncStatus, string> = {
  off: 'Workouts on this device are not uploaded yet.',
  syncing: 'Syncing…',
  synced: 'Synced with your account.',
  waiting: 'Saved on this device. Will sync when back online.',
}

export function Account({ status, onUpload }: { status: SyncStatus; onUpload: () => void }) {
  if (!supabase) return null
  return (
    <Card className="rounded-3xl border-0 ring-0">
      <CardContent className="space-y-3">
        <p role="status" className="text-sm text-muted-foreground">{TEXT[status]}</p>
        {status === 'off' && <Button className="h-11 w-full" onClick={onUpload}>Upload to my account</Button>}
        <Button variant="secondary" className="h-11 w-full" onClick={() => void supabase!.auth.signOut({ scope: 'local' })}>
          Sign out
        </Button>
      </CardContent>
    </Card>
  )
}
