/**
 * Bookshelf: the reader's stories, newest first, with their best quiz score.
 * Lives under (app)/ rather than (protected)/ so signed-out visitors get a
 * friendly invitation instead of a bare gate.
 */

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthOverlay, useAuthProfileReady, useQuery } from 'deepspace'
import { Plus } from 'lucide-react'
import { Button, Switch } from '@/components/ui'
import { runAction } from '@/lib/actions'
import { Flight, NightBackdrop } from '@/components/art/NightFlight'
import { StoryCard } from '@/components/story/StoryCard'
import { cn } from '@/lib/utils'
import { DAILY_STORY_LIMIT, OWNER_PAYS, READER_PAID_DAILY_LIMIT, type QuizAttemptRecord, type StoryRecord } from '@/story/catalog'

export default function HomePage() {
  const { isSignedIn, isLoaded, user } = useAuthProfileReady({ requireUser: true })
  const [showAuth, setShowAuth] = useState(false)

  if (!isLoaded) return null
  if (!isSignedIn) {
    return (
      <div className="relative isolate flex min-h-full flex-col overflow-hidden text-white">
        <NightBackdrop />
        <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-6 pb-[240px] pt-8 md:grid-cols-2 lg:pb-[20vw]">
          <div>
            <h1 className="font-title text-5xl leading-[0.95] text-[#ffee9f] sm:text-6xl lg:text-7xl">
              Your bookshelf is waiting
            </h1>
            <p className="mt-5 max-w-[32ch] text-xl leading-relaxed">
              A grown-up signs in once. Then every story you make is saved here to read again.
            </p>
            <Button
              size="lg"
              className="mt-7 h-14 rounded-xl bg-sun px-8 font-display text-xl text-night hover:bg-[#ffe98f]"
              onClick={() => setShowAuth(true)}
            >
              Sign in to start
            </Button>
          </div>
          <Flight className="mx-auto w-full max-w-[30rem]" />
        </div>
        {showAuth && <AuthOverlay onClose={() => setShowAuth(false)} />}
      </div>
    )
  }
  return (
    <>
      {/* The app owner is always an admin; the actions re-check ownership. */}
      {OWNER_PAYS && user?.role === 'admin' && <WhoPays />}
      <Shelf />
    </>
  )
}

function Shelf() {
  const { records: stories, status } = useQuery<StoryRecord>('stories', { orderBy: 'createdAt', orderDir: 'desc' })
  const { records: attempts } = useQuery<QuizAttemptRecord>('quiz_attempts')

  const best = useMemo(() => {
    const m = new Map<string, { correct: number; total: number }>()
    for (const a of attempts) {
      const prev = m.get(a.data.storyId)
      if (!prev || a.data.correct > prev.correct) m.set(a.data.storyId, { correct: a.data.correct, total: a.data.total })
    }
    return m
  }, [attempts])

  const today = new Date().toISOString().slice(0, 10)
  // Mirrors startStory: failed stories do not use up the reader's day.
  const left = Math.max(
    0,
    (OWNER_PAYS ? DAILY_STORY_LIMIT : READER_PAID_DAILY_LIMIT) - stories.filter((s) => s.createdAt.startsWith(today) && s.data.status !== 'failed').length,
  )
  const stars = [...best.values()].reduce((n, b) => n + b.correct, 0)

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-foreground sm:text-5xl">My bookshelf</h1>
          <p className="mt-1 text-lg text-muted-foreground">
            {stories.length === 0
              ? 'No stories yet. Let’s make your first one!'
              : `${stories.length} ${stories.length === 1 ? 'story' : 'stories'}, ${stars} ${stars === 1 ? 'star' : 'stars'} earned`}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Link
            to="/new"
            className={cn(
              'inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-[17px] font-semibold text-primary-foreground hover:bg-primary/90',
              left === 0 && 'pointer-events-none opacity-50',
            )}
            aria-disabled={left === 0}
          >
            <Plus className="h-5 w-5" aria-hidden /> New story
          </Link>
          <span className="text-sm text-muted-foreground">
            {left} new {left === 1 ? 'story' : 'stories'} left today
          </span>
        </div>
      </div>

      {status === 'loading' ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="sprout-shimmer h-72 rounded-l-md rounded-r-2xl" />
          ))}
        </div>
      ) : stories.length === 0 ? (
        <Link
          to="/new"
          className="group mt-10 flex flex-col items-center overflow-hidden rounded-l-md rounded-r-3xl border-l-[1.5rem] border-primary bg-card px-6 py-12 text-center shadow-[0_18px_34px_-18px_rgba(20,40,120,0.55)] transition-transform hover:-translate-y-1"
        >
          <img src="/art/riders.webp" alt="" className="flight-ride h-44 w-auto" />
          <span className="mt-6 font-display text-3xl text-foreground">Make your first story</span>
          <span className="mt-1 text-muted-foreground">Pick dinosaurs, space, dragons, or anything you like.</span>
        </Link>
      ) : (
        <ul className="mt-10 grid gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => (
            <li key={story.recordId}>
              <StoryCard id={story.recordId} story={story.data} score={best.get(story.recordId)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Owner tools: switch new stories between "I pay" (default) and "readers use
 * their own DeepSpace credits", and see whether the credits ran out today
 * (which flips readers to their own credits until tomorrow or a switch-back).
 */
function WhoPays() {
  const [state, setState] = useState<{ readersPay: boolean; outOfCreditsToday: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    runAction<{ readersPay: boolean; outOfCreditsToday: boolean }>('ownerSettings', {}).then((r) => {
      if (live && r.success) setState(r.data)
    })
    return () => {
      live = false
    }
  }, [])

  async function toggle(on: boolean) {
    setBusy(true)
    const r = await runAction<{ readersPay: boolean }>('setReadersPay', { on })
    setBusy(false)
    if (r.success) setState({ readersPay: r.data.readersPay, outOfCreditsToday: on ? (state?.outOfCreditsToday ?? false) : false })
  }

  if (!state) return null
  const readersPay = state.readersPay || state.outOfCreditsToday
  return (
    <div className="mx-auto mt-6 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-border px-4 py-3 text-[15px]">
      <div>
        <p className="font-semibold text-foreground">Owner tools · Who pays for new stories?</p>
        <p className="text-muted-foreground">
          {state.outOfCreditsToday
            ? 'Your credits ran out today, so readers are asked to use their own. Switch off to try yours again.'
            : readersPay
              ? 'Readers are asked to use their own DeepSpace credits.'
              : 'You pay (from your DeepSpace credits).'}
        </p>
      </div>
      <label className="flex items-center gap-2 font-semibold text-foreground">
        Readers use their own credits
        <Switch checked={readersPay} disabled={busy} onCheckedChange={(on: boolean) => toggle(on)} />
      </label>
    </div>
  )
}
