import { motion, MotionConfig } from 'motion/react'
import { useEffect, useState } from 'react'
import { Account } from '@/components/account'
import { TabBar, type Tab } from '@/components/tab-bar'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { WorkoutComplete } from '@/components/workout-complete'
import { useAuth } from '@/lib/use-auth'
import { useData } from '@/lib/use-data'
import { useSync } from '@/lib/use-sync'
import type { Workout } from '@/lib/workouts'
import { HistoryScreen } from '@/screens/history'
import { LogScreen } from '@/screens/log'
import { SignInScreen } from '@/screens/sign-in'
import { TrendsScreen } from '@/screens/trends'

export default function App() {
  const [data, setData] = useData()
  const [tab, setTab] = useState<Tab>('log')
  const [finished, setFinished] = useState<Workout | null>(null)
  const [later, setLater] = useState(false)
  const show = (next: Tab) => { setTab(next); window.scrollTo(0, 0) }
  const { required, signedIn } = useAuth()
  const status = useSync(data, setData, signedIn)
  const link = () => setData((d) => ({ ...d, linked: true }))
  const unlinked = required && signedIn && !data.linked

  // Nothing on this device yet: start syncing without asking.
  useEffect(() => {
    if (unlinked && !data.workouts.length) link()
  })

  if (required && !signedIn) return <SignInScreen />

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-lg overflow-x-clip px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-32">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          {tab === 'log' && <LogScreen data={data} setData={setData} onFinish={setFinished} />}
          {tab === 'history' && (
            <HistoryScreen data={data} setData={setData}>
              <Account status={status} onUpload={link} />
            </HistoryScreen>
          )}
          {tab === 'trends' && <TrendsScreen data={data} />}
        </motion.div>
      </main>
      <TabBar tab={tab} onSelect={show} />
      <WorkoutComplete workout={finished} onDone={() => { setFinished(null); show('history') }} />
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
