import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Remembered separately so the app still opens with no signal.
const FLAG = 'workout-tracker-signed-in'

export function useAuth() {
  const [signedIn, setSignedIn] = useState(() => localStorage.getItem(FLAG) === '1')

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) localStorage.setItem(FLAG, '1')
      else if (event === 'SIGNED_OUT') localStorage.removeItem(FLAG)
      else return
      setSignedIn(!!session)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Also works when the session has already expired.
  const signOut = async () => {
    await supabase?.auth.signOut({ scope: 'local' }).catch(() => {})
    localStorage.removeItem(FLAG)
    setSignedIn(false)
  }

  return { required: !!supabase, signedIn, signOut }
}
