import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { merge, plan, type Row } from './sync'
import type { SetData } from './use-data'
import type { Data } from './workouts'

export type SyncState =
  | { status: 'off' | 'syncing' | 'synced' | 'offline' | 'signed-out' }
  | { status: 'error'; message: string }

class SignedOut extends Error {}

function explain(error: unknown): SyncState {
  if (error instanceof SignedOut) return { status: 'signed-out' }
  const message = (error as { message?: string })?.message ?? 'Unknown problem'
  if (!navigator.onLine || /failed to fetch|load failed|networkerror|network request/i.test(message)) return { status: 'offline' }
  return { status: 'error', message }
}

export function useSync(data: Data, setData: SetData, signedIn: boolean) {
  const [state, setState] = useState<SyncState>({ status: 'off' })
  const latest = useRef(data)
  latest.current = data
  const busy = useRef(false)
  const again = useRef(false)
  const active = !!supabase && signedIn && !!data.linked

  const sync = useCallback(async () => {
    if (!supabase || !active) return
    if (busy.current) { again.current = true; return }
    busy.current = true
    setState({ status: 'syncing' })
    try {
      do {
        again.current = false
        const { data: auth, error: authError } = await supabase.auth.getSession()
        if (authError) throw authError
        if (!auth.session) throw new SignedOut()
        const rows: Row[] = []
        // The API returns at most 1000 rows at a time.
        for (let from = 0; ; from += 1000) {
          const { data: page, error } = await supabase.from('workouts').select('id,data,deleted').order('id').range(from, from + 999)
          if (error) throw error
          rows.push(...(page as Row[]))
          if (page.length < 1000) break
        }
        const { workouts, deleted = [], revived = [] } = latest.current
        const { upload, erase, take, drop } = plan({ workouts, deleted, revived }, rows)
        const now = new Date().toISOString()
        const changes = [
          ...upload.map((w) => ({ id: w.id, data: w as unknown, deleted: false, updated_at: now })),
          ...erase.map((id) => ({ id, data: null, deleted: true, updated_at: now })),
        ]
        if (changes.length) {
          const { error } = await supabase.from('workouts').upsert(changes, { onConflict: 'user_id,id' })
          if (error) throw error
        }
        // Returning the same object avoids a pointless save and another sync.
        if (take.length || drop.length || deleted.length || revived.length) {
          setData((d) => ({
            ...d,
            workouts: take.length || drop.length ? merge(d.workouts, take, drop, new Set(d.deleted)) : d.workouts,
            deleted: (d.deleted ?? []).filter((id) => !deleted.includes(id)),
            revived: (d.revived ?? []).filter((id) => !revived.includes(id)),
          }))
        }
      } while (again.current)
      setState({ status: 'synced' })
    } catch (error) {
      setState(explain(error))
    } finally {
      busy.current = false
    }
  }, [active, setData])

  // Only real changes to the log start a sync, not every keystroke in a draft.
  useEffect(() => { void sync() }, [sync, data.workouts])
  useEffect(() => {
    const wake = () => { if (document.visibilityState === 'visible') void sync() }
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [sync])

  return { state: active ? state : ({ status: 'off' } as SyncState), retry: sync }
}
