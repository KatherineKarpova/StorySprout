/**
 * One word you can click to hear, like every word in the real book. Plays a
 * static recording from public/landing/, so the front page stays free of
 * sign-in, server calls and credits (see tests/smoke.spec.ts).
 */

import { useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export function HearWord({ word, className }: { word: string; className?: string }) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)

  function play() {
    audio.current ??= new Audio(`/landing/${word}.mp3`)
    const a = audio.current
    a.onended = () => setPlaying(false)
    a.currentTime = 0
    setPlaying(true)
    a.play().catch(() => setPlaying(false))
  }

  return (
    <button
      type="button"
      onClick={play}
      aria-label={`Hear the word ${word}`}
      className={cn(
        'cursor-pointer rounded-sm underline decoration-coral decoration-[3px] underline-offset-4 transition-colors hover:bg-sun focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky',
        playing && 'bg-night text-white decoration-transparent hover:bg-night',
        className,
      )}
    >
      {word}
    </button>
  )
}
