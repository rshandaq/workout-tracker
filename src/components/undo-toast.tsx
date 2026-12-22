import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'

export function UndoToast({ text, onUndo, onClose }: { text: string; onUndo: () => void; onClose: () => void }) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const timer = setTimeout(() => close.current(), 8000)
    return () => clearTimeout(timer)
  }, [])
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} role="status"
      className="fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.5rem)] z-40 mx-auto flex w-[min(24rem,calc(100%-2rem))] items-center gap-2 rounded-full border bg-card/90 p-1.5 pl-5 shadow-lg shadow-black/15 backdrop-blur-xl">
      <span className="flex-1 text-sm font-semibold">{text}</span>
      <Button className="h-11 rounded-full px-5" onClick={onUndo}>Undo</Button>
    </motion.div>
  )
}
