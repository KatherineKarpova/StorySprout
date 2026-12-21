/**
 * One story on the bookshelf, drawn as a chunky keepsake book: a colored
 * spine, the story's own picture as the cover, the title on a plate below.
 */

import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { Panel } from './Panel'
import { gridFor } from '@/story/panels'
import { coverPanel, effectiveLayout } from '@/story/tree'
import { cn } from '@/lib/utils'
import { interestLabel, levelFor, type StoryRecord } from '@/story/catalog'

const SPINES = ['bg-primary', 'bg-sun', 'bg-coral', 'bg-hill', 'bg-sky']

/** The same story always gets the same spine. */
function spineFor(id: string): string {
  let n = 0
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) >>> 0
  return SPINES[n % SPINES.length]
}

interface Props {
  id: string
  story: StoryRecord
  /** Best quiz score so far, if the questions were answered. */
  score?: { correct: number; total: number }
}

export function StoryCard({ id, story: s, score }: Props) {
  const layout = effectiveLayout(s)
  const grid = gridFor(layout)
  const cover = s.imagePaths?.find(Boolean)
  const cooking = s.status !== 'ready' && s.status !== 'failed'
  const topics = (s.interests ?? []).map(interestLabel).join(' & ')
  return (
    <Link
      to={`/story/${id}`}
      className="group flex h-full overflow-hidden rounded-l-md rounded-r-2xl bg-card shadow-[0_14px_26px_-14px_rgba(20,40,120,0.55)] transition-transform hover:-translate-y-1 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary"
    >
      <span aria-hidden className={cn('w-5 shrink-0 border-r-2 border-black/15', spineFor(id))} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {cover && grid ? (
            // Cover = the sheet's cover panel (or its first picture), cropped to the card.
            <Panel src={cover} grid={grid} index={coverPanel(layout)} aspect={4 / 3} alt="" className="h-full w-full" />
          ) : cover ? (
            <img src={cover} alt="" className="h-full w-full object-cover" loading="lazy" />
          ) : (
            // No picture yet: the moon is up, the riders are on their way.
            <div className="absolute inset-0 flex items-center justify-center bg-night" aria-hidden>
              <img
                src={s.status === 'failed' ? '/art/moon.webp' : '/art/riders.webp'}
                alt=""
                className={cn('h-3/5 w-auto', cooking && 'flight-ride', s.status === 'failed' && 'opacity-50')}
              />
            </div>
          )}
        </div>
        <div className="flex-1 p-4 pb-5">
          <p className="text-sm font-bold text-coral">
            {levelFor(s.grade).label}
            {cooking && ', being made…'}
            {s.status === 'failed' && ', didn’t work'}
          </p>
          <p className="mt-0.5 font-display text-2xl leading-tight text-foreground">
            {s.status === 'failed' ? `Oops! The ${topics || 'story'} story got stuck` : s.title || topics || 'New story'}
          </p>
          {score ? (
            <p className="mt-2.5 flex items-center gap-0.5" aria-label={`${score.correct} of ${score.total} stars`}>
              {Array.from({ length: score.total }, (_, i) => (
                <Star
                  key={i}
                  className={cn('h-6 w-6', i < score.correct ? 'fill-[#ffcf33] text-[#c98a00]' : 'text-border')}
                  aria-hidden
                />
              ))}
            </p>
          ) : (
            s.status === 'ready' && <p className="mt-2 text-[15px] text-muted-foreground">Questions waiting</p>
          )}
        </div>
      </div>
    </Link>
  )
}
