import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { plan, type Row } from './sync'
import type { SetData } from './use-data'
import type { Data } from './workouts'

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'waiting'

export function useSync(data: Data, setData: SetData, signedIn: boolean) {
  const [status, setStatus] = useState<SyncStatus>('off')
  const latest = useRef(data)
  latest.current = data
  const busy = useRef(false)
  const again = useRef(false)
  const active = !!supabase && signedIn && !!data.linked

  const sync = useCallback(async () => {
    if (!supabase || !active) return
    if (busy.current) { again.current = true; return }
    busy.current = true
    setStatus('syncing')
    try {
      do {
        again.current = false
        const { data: session } = await supabase.auth.getSession()
        if (!session.session) throw new Error('no session')
        const rows: Row[] = []
        // The API returns at most 1000 rows at a time.
        for (let from = 0; ; from += 1000) {
          const { data: page, error } = await supabase.from('workouts').select('id,data,deleted').order('id').range(from, from + 999)
          if (error) throw error
          rows.push(...(page as Row[]))
          if (page.length < 1000) break
        }
        const { workouts, deleted = [], revived = [] } = latest.current
        const { upload, erase, add, drop } = plan({ workouts, deleted, revived }, rows)
        const now = new Date().toISOString()
        const changes = [
          ...upload.map((w) => ({ id: w.id, data: w, deleted: false, updated_at: now })),
          ...erase.map((id) => ({ id, data: null, deleted: true, updated_at: now })),
        ]
        if (changes.length) {
          const { error } = await supabase.from('workouts').upsert(changes, { onConflict: 'user_id,id' })
          if (error) throw error
        }
        setData((d) => {
          const have = new Set(d.workouts.map((w) => w.id))
          const gone = new Set(d.deleted)
          const incoming = add.filter((w) => !have.has(w.id) && !gone.has(w.id))
          const sentDeletes = new Set(deleted)
          const sentRevivals = new Set(revived)
          const stillDeleted = (d.deleted ?? []).filter((id) => !sentDeletes.has(id))
          const stillRevived = (d.revived ?? []).filter((id) => !sentRevivals.has(id))
          // Returning the same object avoids a pointless save and re-sync.
          if (!incoming.length && !drop.length && stillDeleted.length === gone.size && stillRevived.length === (d.revived?.length ?? 0)) return d
          return { ...d, workouts: [...d.workouts.filter((w) => !drop.includes(w.id)), ...incoming], deleted: stillDeleted, revived: stillRevived }
        })
      } while (again.current)
      setStatus('synced')
    } catch {
      // Offline or the server is unreachable: everything stays on the phone until next time.
      setStatus('waiting')
    } finally {
      busy.current = false
    }
  }, [active, setData])

  useEffect(() => { void sync() }, [sync, data.workouts, data.deleted])
  useEffect(() => {
    const wake = () => { if (document.visibilityState === 'visible') void sync() }
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [sync])

  return active ? status : 'off'
}
