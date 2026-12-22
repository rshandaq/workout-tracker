import { useState, type FormEvent } from 'react'
import { ScreenTitle } from '@/components/screen-title'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { supabase } from '@/lib/supabase'

const FIELD = 'h-12 rounded-2xl border-0 bg-card px-4 dark:bg-card'

export function SignInScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const result = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (result.error) {
      setError(result.error.status === 400 ? 'Wrong email or password.' : 'Could not sign in. Check your connection.')
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <ScreenTitle eyebrow="Welcome">Workouts</ScreenTitle>
      <form className="mt-4 space-y-3" onSubmit={submit}>
        <Input className={FIELD} type="email" autoComplete="username" placeholder="Email" aria-label="Email" required
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input className={FIELD} type="password" autoComplete="current-password" placeholder="Password" aria-label="Password" required
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy} className="h-13 w-full rounded-full text-base font-semibold">
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </main>
  )
}
