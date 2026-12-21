/**
 * The open book at the top of the front page: the first pages of the sample
 * story (/demo), with its real words, pictures and first choice. Picking an
 * option turns the page. Phones show the left page only.
 */

import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { HearWord } from './HearWord'

interface PreviewPage {
  picture: string
  alt: string
  text: ReactNode
}

type SpreadId = 'start' | 'sky' | 'garden'

const SPREADS: Record<SpreadId, [PreviewPage, PreviewPage]> = {
  start: [
    {
      picture: 'backyard',
      alt: 'Lila, in a yellow raincoat, and her gray cat Moss meet a glowing fairy by the roses at night.',
      text: (
        <>
          One night, Lila and her cat Moss went into the backyard. Suddenly, a tiny light blinked near the{' '}
          <HearWord word="roses" />. It was Pip, a fairy with silver wings. “My star fell down from the sky,” Pip said
          sadly.
        </>
      ),
    },
    {
      picture: 'star',
      alt: 'Lila kneels by a glowing star while Pip sprinkles sparkle dust on Moss.',
      text: 'Lila knelt down in the wet grass. Under a leaf, a tiny star was glowing softly. “We can help you,” Lila whispered to Pip. Pip sprinkled sparkle dust on Moss, and he grew big and fluffy.',
    },
  ],
  sky: [
    {
      picture: 'sky',
      alt: 'Lila rides Moss through the clouds while Pip carries the star.',
      text: (
        <>
          Moss zoomed up past the clouds with Lila holding tight. Pip flew beside them, carrying the little star. Soon
          they floated among twinkling stars and spinning planets. Moss purred happily as they floated{' '}
          <HearWord word="higher" /> and higher.
        </>
      ),
    },
    {
      picture: 'planet',
      alt: 'Moss and Pip float between a ringed planet and a glowing moon.',
      text: 'Ahead, a big planet with shiny rings floated in the dark. Off to the side, a quiet moon glowed soft and white. “Which way should we go?” Pip asked, twirling her wings.',
    },
  ],
  garden: [
    {
      picture: 'garden',
      alt: 'Lila, Moss and Pip walk into a garden of pink and gold flowers.',
      text: (
        <>
          Pip led Lila and Moss through a gate of twisting vines. Inside the fairy <HearWord word="garden" /> glowed
          with pink and gold flowers. Tiny fairies waved hello from the flower bells. Everything smelled sweet, like
          honey and rain.
        </>
      ),
    },
    {
      picture: 'sunflower',
      alt: 'A tall sunflower beside a pond where a green frog sits on a lily pad.',
      text: 'In the middle, a tall sunflower reached up toward the sky. Its golden top was lost in the clouds. Beside a pond, a wise old frog sat on a lily pad. “Hello, little friends,” croaked the frog kindly.',
    },
  ],
}

const OPTIONS: { to: SpreadId; label: string; picture: string }[] = [
  { to: 'sky', label: 'Ride Moss up into the sky.', picture: 'sky' },
  { to: 'garden', label: 'Follow Pip into the fairy garden.', picture: 'garden' },
]

export function BookPreview() {
  const [at, setAt] = useState<SpreadId>('start')
  const firstPage = at === 'start' ? 1 : 3

  return (
    <div data-testid="book-preview">
      {/* Moon-yellow boards, white pages, a fold down the middle. */}
      <div className="rounded-xl bg-sun p-2 text-night shadow-[0_30px_60px_-20px_rgba(5,10,50,0.8)] sm:p-3.5">
        <div key={at} className="sprout-page grid bg-white sm:grid-cols-2" aria-live="polite">
          {SPREADS[at].map((page, i) => (
            <div
              key={page.picture}
              className={
                i === 0
                  ? 'flex flex-col sm:border-r sm:border-black/15 sm:bg-linear-to-l sm:from-black/8 sm:to-transparent sm:to-8%'
                  : 'hidden flex-col sm:flex sm:bg-linear-to-r sm:from-black/8 sm:to-transparent sm:to-8%'
              }
            >
              <img
                src={`/landing/${page.picture}.webp`}
                alt={page.alt}
                width={720}
                height={720}
                className="aspect-[5/4] w-full object-cover"
              />
              <p className="px-5 pb-3 pt-5 text-[18px] leading-[1.6] lg:px-8 lg:text-[20px]">{page.text}</p>
              <p className="mt-auto pb-3 text-center text-sm" aria-hidden>
                {firstPage + i}
              </p>
            </div>
          ))}
        </div>
      </div>

      {at === 'start' ? (
        <div className="mt-8">
          <p className="font-title text-3xl text-[#ffee9f] sm:text-4xl">What should Lila do next?</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {OPTIONS.map((o) => (
              <button
                key={o.to}
                type="button"
                data-testid={`preview-${o.to}`}
                onClick={() => setAt(o.to)}
                className="flex cursor-pointer items-center gap-4 overflow-hidden rounded-xl bg-white pr-4 text-left text-[18px] font-bold text-night transition-colors hover:bg-sun focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white"
              >
                <img src={`/landing/${o.picture}.webp`} alt="" width={720} height={720} className="h-24 w-28 shrink-0 object-cover" />
                {o.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-[17px]">
          <Link to="/demo" className="font-title text-3xl text-[#ffee9f] underline decoration-2 underline-offset-4 hover:decoration-4">
            Read the rest of Lila's story
          </Link>
          <button type="button" onClick={() => setAt('start')} className="cursor-pointer underline underline-offset-4">
            Go back and pick the other one
          </button>
        </div>
      )}
    </div>
  )
}
