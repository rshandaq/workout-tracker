import { Component, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { downloadJson } from '@/lib/format'

/** Shown instead of a blank screen if something breaks. Reads storage directly, so it cannot break too. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (!this.state.failed) return this.props.children
    const download = () => {
      const stored = localStorage.getItem('workout-tracker-v1') ?? 'null'
      let value: unknown = stored
      try { value = JSON.parse(stored) } catch { /* Keep the raw text. */ }
      downloadJson('workouts', value)
    }
    return (
      <main role="alert" className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 px-6">
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p className="text-muted-foreground">Your workouts are still saved on this device. Reloading usually fixes this.</p>
        <Button className="h-12 rounded-full" onClick={() => location.reload()}>Reload</Button>
        <Button variant="secondary" className="h-12 rounded-full" onClick={download}>Download backup</Button>
      </main>
    )
  }
}
