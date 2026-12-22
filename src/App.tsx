import { motion, MotionConfig } from 'motion/react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Account } from '@/components/account'
import { RestTimer } from '@/components/rest-timer'
import { TabBar, type Tab } from '@/components/tab-bar'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { UndoToast } from '@/components/undo-toast'
import { WorkoutComplete } from '@/components/workout-complete'
import { useAuth } from '@/lib/use-auth'
import { useData } from '@/lib/use-data'
import { useSync } from '@/lib/use-sync'
import { remove, restore, ROUTINES, type Draft, type Workout } from '@/lib/workouts'
import { HistoryScreen } from '@/screens/history'
import { LogScreen } from '@/screens/log'
import { SettingsScreen } from '@/screens/settings'
import { SignInScreen } from '@/screens/sign-in'

// The charts are large, so they load only when needed.
const TrendsScreen = lazy(() => import('@/screens/trends').then((m) => ({ default: m.TrendsScreen })))

export default function App() {
  const { data, setData, saveFailed } = useData()
  const [tab, setTab] = useState<Tab>('log')
  const [finished, setFinished] = useState<Workout | null>(null)
  const [editing, setEditing] = useState<Draft | null>(null)
  const [deleted, setDeleted] = useState<Workout | null>(null)
  const [later, setLater] = useState(false)
  const show = (next: Tab) => { setTab(next); window.scrollTo(0, 0) }
  const { required, signedIn, signOut } = useAuth()
  const { state, retry } = useSync(data, setData, signedIn)
  const link = () => setData((d) => ({ ...d, linked: true }))
  const unlinked = required && signedIn && !data.linked
  const resting = data.draft && data.restEnd

  // Nothing on this device yet: start syncing without asking.
  useEffect(() => {
    if (unlinked && !data.workouts.length) link()
  })

  if (required && !signedIn) return <SignInScreen />

  return (
    <MotionConfig reducedMotion="user">
      <main className={`mx-auto max-w-lg overflow-x-clip px-4 pt-[calc(1rem+env(safe-area-inset-top))] ${resting ? 'pb-52' : 'pb-32'}`}>
        {saveFailed && (
          <p role="alert" className="mb-3 rounded-2xl bg-destructive p-4 text-sm font-semibold text-white dark:text-black">
            Changes can’t be saved on this device; its storage may be full. Download a backup in Settings before closing the app.
          </p>
        )}
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          {tab === 'log' && <LogScreen data={data} setData={setData} onFinish={setFinished} />}
          {tab === 'history' && (
            <HistoryScreen data={data} setData={setData} editing={editing} setEditing={setEditing}
              onDelete={(w) => { setData((d) => remove(d, w.id)); setDeleted(w) }} />
          )}
          {tab === 'trends' && (
            <Suspense fallback={<p role="status" className="p-8 text-center text-muted-foreground">Loading…</p>}>
              <TrendsScreen data={data} setData={setData} />
            </Suspense>
          )}
          {tab === 'settings' && (
            <SettingsScreen data={data} setData={setData}>
              {required && <Account state={state} onUpload={link} onRetry={retry} onSignOut={signOut} />}
            </SettingsScreen>
          )}
        </motion.div>
      </main>
      {resting && <RestTimer end={data.restEnd!} onChange={(restEnd) => setData((d) => ({ ...d, restEnd }))} />}
      {deleted && !resting && (
        <UndoToast key={deleted.id} text={`${ROUTINES[deleted.routine].label} deleted`} onClose={() => setDeleted(null)}
          onUndo={() => { setData((d) => restore(d, [deleted])); setDeleted(null) }} />
      )}
      <TabBar tab={tab} onSelect={show} alert={state.status === 'error' || state.status === 'signed-out'} />
      <WorkoutComplete workout={finished} all={data.workouts} onDone={() => { setFinished(null); show('history') }} />
      <AlertDialog open={unlinked && data.workouts.length > 0 && !later}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Upload your workouts?</AlertDialogTitle>
            <AlertDialogDescription>
              This device has {data.workouts.length} saved. Uploading adds them to your account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setLater(true)}>Not now</AlertDialogCancel>
            <AlertDialogAction onClick={link}>Upload</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MotionConfig>
  )
}
