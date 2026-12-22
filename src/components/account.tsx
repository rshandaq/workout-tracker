import { ConfirmButton } from '@/components/confirm-button'
import { Panel } from '@/components/progress/panel'
import { Button } from '@/components/ui/button'
import type { SyncState } from '@/lib/use-sync'

const TEXT: Record<Exclude<SyncState['status'], 'error'>, string> = {
  off: 'Workouts on this device are not uploaded yet.',
  syncing: 'Syncing…',
  synced: 'All workouts are synced with your account.',
  offline: 'You’re offline. Workouts are saved here and will sync when you’re back.',
  'signed-out': 'Your sign-in has expired. Workouts are saved here, but not syncing.',
}

type Props = { state: SyncState; onUpload: () => void; onRetry: () => void; onSignOut: () => void }

export function Account({ state, onUpload, onRetry, onSignOut }: Props) {
  const { status } = state
  return (
    <Panel title="Account">
      <p role="status" className="text-sm text-muted-foreground">
        {status === 'error' ? `Syncing failed: ${state.message}. Workouts are still saved on this device.` : TEXT[status]}
      </p>
      {status === 'off' && <Button className="h-11 w-full" onClick={onUpload}>Upload to my account</Button>}
      {(status === 'error' || status === 'offline') && <Button className="h-11 w-full" onClick={onRetry}>Try again</Button>}
      {status === 'signed-out' ? (
        <Button className="h-11 w-full" onClick={onSignOut}>Sign in again</Button>
      ) : (
        <ConfirmButton title="Sign out?" action="Sign out" onConfirm={onSignOut}
          description="Workouts already on this device stay on it.">
          Sign out
        </ConfirmButton>
      )}
    </Panel>
  )
}
