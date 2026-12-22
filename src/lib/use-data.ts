import { useEffect, useState } from 'react'
import { salvage, type Data } from './workouts'

const KEY = 'workout-tracker-v1'
/** Entries that could not be read. Kept so nothing is ever thrown away. */
const ASIDE = 'workout-tracker-unreadable'

export function readAside(): unknown[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(ASIDE) ?? '[]')
    return Array.isArray(list) ? list : [list]
  } catch {
    return []
  }
}

/** Returns false if the entries could not be stored. */
function setAside(entries: unknown[]) {
  const known = readAside()
  const seen = new Set(known.map((e) => JSON.stringify(e)))
  const fresh = entries.filter((e) => !seen.has(JSON.stringify(e)))
  try {
    if (fresh.length) localStorage.setItem(ASIDE, JSON.stringify([...known, ...fresh]))
    return true
  } catch {
    return false
  }
}

export const clearAside = () => localStorage.removeItem(ASIDE)

function load(): { data: Data; safe: boolean } {
  const stored = localStorage.getItem(KEY)
  let raw: unknown = null
  let bad: unknown[] = []
  try {
    raw = JSON.parse(stored ?? 'null')
  } catch {
    bad = [stored]
  }
  const result = salvage(raw)
  bad.push(...result.bad)
  // If the bad entries cannot be copied aside, leave the original untouched.
  return { data: result.data, safe: setAside(bad) }
}

export function useData() {
  const [first] = useState(load)
  const [data, setData] = useState(first.data)
  const [saveFailed, setSaveFailed] = useState(!first.safe)

  useEffect(() => {
    if (!first.safe) return
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }, [data, first])

  // Another tab saved: take its version, so the two do not overwrite each other.
  useEffect(() => {
    const changed = (e: StorageEvent) => { if (e.key === KEY && e.newValue) setData(load().data) }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])

  return { data, setData, saveFailed }
}

export type SetData = ReturnType<typeof useData>['setData']
