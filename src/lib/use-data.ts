import { useEffect, useState } from 'react'
import { isValidData, type Data } from './workouts'

// Same key and shape as the first version of the app.
const KEY = 'workout-tracker-v1'

function load(): Data {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (isValidData(saved)) return { draft: null, ...(saved as Partial<Data>), unit: saved.unit, workouts: saved.workouts }
  } catch {
    // Unreadable storage: start fresh.
  }
  return { unit: 'lb', workouts: [], draft: null }
}

export function useData() {
  const [data, setData] = useState(load)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(data)), [data])
  return [data, setData] as const
}

export type SetData = ReturnType<typeof useData>[1]
