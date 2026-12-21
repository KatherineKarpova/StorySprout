/**
 * Landing page — STATIC (no providers, prerendered at build). Speaks to the
 * grown-up who signs in; the app itself speaks to the child.
 *
 * The page is one trip through a night and a day, like the sample story: it
 * takes off over Lila's street, passes morning and noon, and lands on the
 * picnic hill under the stars. Every character is from the story the app
 * really made (/demo): whole pictures in public/landing/, cut-outs in
 * public/art/. Those are copies, so re-exporting the sample never changes
 * this page. The painted backgrounds come from scripts/paint-backgrounds.py.
 */

import { Link } from 'react-router-dom'
import { Flight, NightBackdrop } from '../components/art/NightFlight'
import { BookPreview } from '../components/landing/BookPreview'
import { HearWord } from '../components/landing/HearWord'
import { Logo } from '../components/Logo'
import { PrivacyNote } from '../components/PrivacyNote'
import { Seo } from '../components/Seo'
import { seo } from '../seo'

/** The sample story's cast, described the way you would type it. */
const CAST = [
  {
    name: 'Lila',
    look: 'a 7 year old girl with dark African American skin, curly brown hair in two puffs, a yellow raincoat and light blue boots',
    picture: 'lila',
    width: 576,
    height: 1216,
    // Heights on the shared ground line: Lila is tallest, Pip never lands.
    size: 'h-[17rem] sm:h-[23rem] lg:h-[29rem]',
  },
  {
    name: 'Moss',
    look: 'her cat, fluffy and gray with a white chest, green eyes and a red collar',
    picture: 'moss',
    width: 636,
    height: 512,
    size: 'h-[7rem] sm:h-[11rem] lg:h-[15rem]',
  },
  {
    name: 'Pip',
    look: 'a tiny fairy with short silver hair, clear wings and a mint green dress',
    picture: 'pip',
    width: 396,
    height: 426,
    size: 'mb-24 h-[5rem] sm:h-[8rem] lg:mb-36 lg:h-[10.5rem]',
  },
]

/** Example questions about the sample story, under the labels the quiz uses. */
const QUESTIONS = [
  { label: 'What happened?', ask: 'What fell down from the sky?' },
  { label: 'Think about it!', ask: 'How does Pip feel about losing her star? How can you tell?' },
  { label: 'Why did it happen?', ask: 'Why did Moss grow big and fluffy?' },
  { label: 'Problem solver!', ask: 'What would be a good way to get the star back up to the sky?' },
  { label: 'Think about it!', ask: 'Why does the star belong in the gap between the rings?' },
]

const CTA =
  'inline-flex h-14 items-center rounded-xl bg-sun px-7 font-display text-xl text-night transition-colors hover:bg-[#ffe98f] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white'

export default function Landing() {
  return (
    <>
      <Seo {...seo} path="/" />
      <div data-testid="static-landing" className="min-h-screen overflow-x-clip bg-night text-[18px] text-night">
        <main>
          {/* ── Take-off, over Lila's street ─────────────────────────── */}
          <section className="relative isolate pb-[230px] text-white lg:pb-[21vw]">
            <NightBackdrop />
            <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
              <span className="font-title flex items-center gap-2 text-[1.7rem]">
                <Logo className="h-11 w-11" /> StorySprout
              </span>
              <Link to="/home" className="font-bold underline-offset-4 hover:underline">
                Sign in
              </Link>
            </header>
            <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-4 sm:px-8 lg:grid-cols-[6fr_6fr] lg:gap-6 lg:pt-2">
              <div>
                <h1 className="font-title max-w-[5.6em] text-[clamp(3.3rem,6.9vw,6.4rem)] leading-[0.92] text-[#ffee9f]">
                  Your kid is the hero of this book.
                </h1>
                <p className="mt-6 max-w-[36ch] text-xl leading-relaxed">
                  Give the hero your child's name, age and looks. StorySprout writes and draws a brand-new picture book
                  around them, at the level they read. They decide what happens next.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <Link to="/new" className={CTA}>
                    Make a story
                  </Link>
                  <Link to="/demo" className="font-bold underline decoration-2 underline-offset-4 hover:decoration-4">
                    Read a sample story
                  </Link>
                </div>
                <p className="mt-6">For readers ages 6 to 10, grades 1 to 3.</p>
              </div>
              <div className="plane-mid">
                <Flight takeoff className="mx-auto w-[88%] max-w-[40rem] lg:w-full" />
              </div>
            </div>
          </section>

          {/* ── The book opens ───────────────────────────────────────── */}
          <section className="px-4 pb-40 pt-10 text-white sm:px-8 lg:pb-[17vw]">
            <div className="mx-auto max-w-5xl">
              <BookPreview />
            </div>
          </section>

          {/* ── Morning: meet the cast ───────────────────────────────── */}
          <section className="art-clouds bg-background" data-testid="landing-characters">
            <div className="mx-auto max-w-7xl px-5 pt-14 sm:px-8 lg:pt-20">
              <div className="grid gap-x-14 gap-y-5 md:grid-cols-[7fr_5fr] md:items-end">
                <h2 className="font-title text-5xl leading-[0.98] sm:text-6xl lg:text-7xl">
                  Put them in it. Bring the cat, too.
                </h2>
                <p className="leading-relaxed">
                  Children love finding themselves in a book. Make a character who is their age, has their name and
                  looks like them. Then add their pet, their best friend, or anyone they dream up, for up to three in
                  all.
                </p>
              </div>
            </div>
            {/* The cast on one floor, sized next to each other like a model sheet. */}
            <div className="mx-auto mt-10 grid max-w-7xl grid-cols-[5fr_5fr_3fr] items-end px-5 sm:px-8 md:grid-cols-3" aria-hidden>
              {CAST.map((c) => (
                <img
                  key={c.name}
                  src={`/art/${c.picture}.webp`}
                  alt=""
                  width={c.width}
                  height={c.height}
                  loading="lazy"
                  className={`relative z-[1] mx-auto w-auto max-w-full object-contain object-bottom ${c.size}`}
                />
              ))}
            </div>
            <div className="art-edge art-edge-below bg-white">
              <div className="mx-auto max-w-7xl px-5 pb-10 pt-8 sm:px-8 lg:pb-14">
                <dl className="grid gap-x-12 gap-y-6 md:grid-cols-3">
                  {CAST.map((c) => (
                    <div key={c.name}>
                      <dt className="font-title text-4xl lg:text-5xl">{c.name}</dt>
                      <dd className="mt-1.5 leading-snug">{c.look}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-10 max-w-[66ch] leading-relaxed">
                  The more you describe, the closer the pictures get. Say their skin color (like light Caucasian or dark
                  African American), their hair, their glasses, their freckles, the green cap they never take off.
                </p>
              </div>
            </div>
          </section>

          {/* ── One lane, two kinds of story ─────────────────────────── */}
          <section className="grid md:min-h-[52rem] md:grid-cols-2 md:bg-[url('/art/two-ways.webp')] md:bg-cover md:bg-center">
            <div className="bg-[url('/art/two-ways.webp')] bg-[length:auto_100%] bg-left px-5 pb-12 pt-20 sm:px-8 md:bg-none lg:pt-32">
              <div className="md:ml-auto md:max-w-[36rem] md:pr-20">
                <h2 className="font-title text-5xl leading-none lg:text-6xl">Go on an adventure</h2>
                <p className="mt-4 max-w-[36ch] leading-relaxed">
                  Something needs fixing, and your reader picks the plan. Each choice leads somewhere different, so the
                  second read is a new story.
                </p>
                <img
                  src="/landing/slide.webp"
                  alt="Lila slides down a petal slide from a giant sunflower while fairies cheer."
                  width={720}
                  height={720}
                  loading="lazy"
                  className="art-frame mt-8 w-full max-w-[25rem] -rotate-2"
                />
              </div>
            </div>
            <div className="relative min-h-[41rem] bg-[#14226b] bg-[url('/art/two-ways.webp')] bg-[length:auto_60%] bg-right-bottom bg-no-repeat px-5 pt-14 text-white sm:px-8 md:bg-transparent md:bg-none md:pt-20 lg:pt-32">
              <div className="md:max-w-[32rem] md:pl-12">
                <h2 className="font-title text-5xl leading-none text-[#ffee9f] lg:text-6xl">Or solve a mystery</h2>
                <p className="mt-4 max-w-[36ch] leading-relaxed">
                  The gold medal is gone, and there's mud on the floor. Your reader picks where to look and who to ask,
                  then guesses who did it before the book tells. It's never anything scary.
                </p>
              </div>
            </div>
          </section>

          {/* ── Noon, by the pond ────────────────────────────────────── */}
          <section className="art-edge bg-sun">
            <div className="mx-auto grid max-w-7xl items-end gap-10 px-5 pb-24 pt-14 sm:px-8 md:grid-cols-[8fr_5fr] lg:pb-32 lg:pt-20">
              <div>
                <p className="font-title text-[clamp(3rem,7.4vw,6.75rem)] leading-[1.02]">
                  “Hello, little friends,”{' '}
                  <HearWord word="croaked" className="decoration-[6px] underline-offset-[10px] hover:bg-white" /> the
                  frog kindly.
                </p>
                <h2 className="mt-10 text-3xl">Stuck on a word? Click it.</h2>
                <p className="mt-2 max-w-[52ch] leading-relaxed">
                  If your child is struggling to pronounce a word in their story, they can click it to hear the correct
                  pronunciation. Go ahead, try “croaked.”
                </p>
              </div>
              <img
                src="/art/frog.webp"
                alt="A green frog sits on a lily pad."
                width={622}
                height={484}
                loading="lazy"
                className="mx-auto w-full max-w-md"
              />
            </div>
          </section>

          {/* ── Dusk: five questions, one path of stars ──────────────── */}
          <section className="art-edge bg-primary text-white">
            <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-28 pt-14 sm:px-8 md:grid-cols-[5fr_7fr] md:gap-16 lg:pb-36 lg:pt-20">
              <div>
                <h2 className="font-title text-5xl leading-none sm:text-6xl">Then, 5 reading comprehension questions.</h2>
                <p className="mt-6 max-w-[40ch] leading-relaxed">
                  Every story ends with five, about the path your child chose. They encourage critical thinking: what
                  happened, why it happened, and how to solve the problem.
                </p>
                <p className="mt-4 max-w-[40ch] leading-relaxed">
                  In a mystery, they guess who did it first. That one is extra.
                </p>
              </div>
              <ol className="relative space-y-9">
                <span
                  aria-hidden
                  className="absolute bottom-8 left-[1.9rem] top-8 border-l-[3px] border-dotted border-sun/70"
                />
                {QUESTIONS.map((q, i) => (
                  <li key={q.ask} className="relative grid grid-cols-[4rem_1fr] items-center gap-5">
                    <Star n={i + 1} turn={TURNS[i]} />
                    <div>
                      <p className="font-bold text-[#ffee9f]">{q.label}</p>
                      <p className="text-2xl leading-snug">{q.ask}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* ── Landing on the hill ──────────────────────────────────── */}
          <section className="-mt-px bg-primary">
            <div className="bg-[linear-gradient(to_bottom,var(--color-primary),transparent_9rem),url('/art/hill.webp')] bg-cover bg-bottom px-5 pt-16 text-center text-white sm:px-8 lg:pt-24">
              <h2>
                <span className="font-title block text-[clamp(5rem,14vw,12rem)] leading-[0.85] text-[#ffee9f]">The end.</span>
                <span className="font-title mt-5 block text-4xl sm:text-5xl">Now make theirs.</span>
              </h2>
              <Link to="/new" className={`${CTA} mt-8`}>
                Make a story
              </Link>
              <img
                src="/art/picnic.webp"
                alt="Lila hugs Moss on a picnic blanket under the stars, with Pip beside them."
                width={1529}
                height={1073}
                loading="lazy"
                className="mx-auto mt-6 w-full max-w-2xl"
              />
            </div>
          </section>
        </main>

        <footer className="bg-hill text-white">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 text-[16px] leading-relaxed sm:px-8 md:grid-cols-[7fr_4fr] md:gap-16">
            <div data-testid="privacy-note">
              <h2 className="text-xl">A note on privacy</h2>
              <PrivacyNote className="mt-2" />
            </div>
            <p className="md:pt-9">
              Stories are written by AI with child-safety instructions. A grown-up nearby is still the best co-reader.
            </p>
          </div>
        </footer>
      </div>
    </>
  )
}

/** Stars are what the quiz pays out, so its questions are numbered with them. */
const TURNS = [-8, 11, -3, 15, -12]

function Star({ n, turn }: { n: number; turn: number }) {
  return (
    <span aria-hidden className="relative flex h-16 w-16 items-center justify-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 text-sun" style={{ transform: `rotate(${turn}deg)` }}>
        <path
          d="M32 3 L40.5 21.5 L61 24 L46 38 L50.5 59 L32 48.5 L13.5 59 L18 38 L3 24 L23.5 21.5 Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative pt-1 font-display text-2xl leading-none text-night">{n}</span>
    </span>
  )
}
