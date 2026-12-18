/**
 * Landing page — STATIC (no providers, prerendered at build). Speaks to the
 * grown-up who signs in; the app itself speaks to the child.
 *
 * Every picture is from the sample story the app really made (/demo), cut out
 * of its sheet into public/landing/. Those are copies, so re-exporting the
 * sample never changes this page.
 */

import { Link } from 'react-router-dom'
import { BookPreview } from '../components/landing/BookPreview'
import { HearWord } from '../components/landing/HearWord'
import { PawTrail } from '../components/landing/PawTrail'
import { Logo } from '../components/Logo'
import { PrivacyNote } from '../components/PrivacyNote'
import { Seo } from '../components/Seo'
import { seo } from '../seo'

/** Who is in the garden picture, described the way you would type it. */
const CAST = [
  {
    name: 'Lila',
    look: 'a 7 year old girl with dark African American skin, curly brown hair in two puffs, a yellow raincoat and light blue boots',
  },
  { name: 'Moss', look: 'her cat, fluffy and gray with a white chest, green eyes and a red collar' },
  { name: 'Pip', look: 'a tiny fairy with short silver hair, clear wings and a mint green dress' },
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
  'inline-flex h-14 items-center rounded-lg bg-night px-7 font-display text-xl font-semibold text-white transition-colors hover:bg-[#33427a] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky'

export default function Landing() {
  return (
    <>
      <Seo {...seo} path="/" />
      <div data-testid="static-landing" className="min-h-screen bg-sun text-[18px] text-night">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <span className="font-display flex items-center gap-2 text-2xl font-semibold">
            <Logo className="h-10 w-10" /> StorySprout
          </span>
          <Link to="/home" className="font-bold underline-offset-4 hover:underline">
            Sign in
          </Link>
        </header>

        <main>
          <section className="mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[5fr_7fr] lg:gap-14 lg:pb-24 lg:pt-10">
            <div>
              <h1 className="text-[clamp(3.25rem,6.4vw,5.25rem)] font-semibold leading-[0.95] tracking-[-0.025em]">
                Your kid is the hero of this book.
              </h1>
              <p className="mt-6 max-w-[34ch] text-xl leading-relaxed">
                Give the hero your child's name, age and looks. StorySprout writes and draws a brand-new picture book
                around them, at the level they read. They decide what happens next.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link to="/new" className={CTA}>
                  Make a story
                </Link>
                <Link to="/demo" className="font-bold underline decoration-2 underline-offset-4 hover:decoration-4">
                  Read a sample story
                </Link>
              </div>
              <p className="mt-8">For readers ages 6 to 10, grades 1 to 3.</p>
            </div>
            <BookPreview />
          </section>

          <section className="bg-white" data-testid="landing-characters">
            <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-2 md:gap-16 lg:py-24">
              <figure>
                <img
                  src="/landing/garden.webp"
                  alt="Lila, in a yellow raincoat and blue boots, walks through a flower garden with Moss the gray cat and Pip the fairy."
                  width={720}
                  height={720}
                  loading="lazy"
                  className="w-full rounded-lg"
                />
                <figcaption className="mt-3 text-[16px]">Lila, Moss and Pip, in a book StorySprout made.</figcaption>
              </figure>
              <div>
                <h2 className="text-4xl font-semibold leading-[1.05] sm:text-5xl">Put them in it. Bring the cat, too.</h2>
                <p className="mt-5 leading-relaxed">
                  Children love finding themselves in a book. Make a character who is their age, has their name and
                  looks like them. Then add their pet, their best friend, or anyone they dream up, for up to three in
                  all.
                </p>
                <dl className="mt-7 border-t-2 border-night">
                  {CAST.map((c) => (
                    <div key={c.name} className="grid grid-cols-[4.5rem_1fr] gap-3 border-b border-night/25 py-3.5">
                      <dt className="font-display text-xl font-semibold">{c.name}</dt>
                      <dd className="leading-snug">{c.look}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-5 leading-relaxed">
                  The more you describe, the closer the pictures get. Say their skin color (like light Caucasian or
                  dark African American), their hair, their glasses, their freckles, the green cap they never take off.
                </p>
              </div>
            </div>
          </section>

          <section className="grid md:grid-cols-2">
            <div className="flex flex-col bg-[#bfe6f5] px-5 pt-14 sm:px-8 md:items-end lg:pt-20">
              <div className="w-full md:max-w-[32rem] md:pr-8">
                <h2 className="text-4xl font-semibold leading-[1.05] sm:text-5xl">Go on an adventure</h2>
                <p className="mt-4 max-w-[38ch] leading-relaxed">
                  Something needs fixing, and your reader picks the plan. Each choice leads somewhere different, so the
                  second read is a new story.
                </p>
                <img
                  src="/landing/slide.webp"
                  alt="Lila slides down a petal slide from a giant sunflower while fairies cheer."
                  width={720}
                  height={720}
                  loading="lazy"
                  className="mt-8 aspect-[4/3] w-full rounded-t-lg object-cover"
                />
              </div>
            </div>
            <div className="flex flex-col bg-night px-5 pt-14 text-white sm:px-8 lg:pt-20">
              <div className="flex w-full grow flex-col md:max-w-[32rem] md:pl-8">
                <h2 className="text-4xl font-semibold leading-[1.05] sm:text-5xl">Or solve a mystery</h2>
                <p className="mt-4 max-w-[38ch] leading-relaxed">
                  The gold medal is gone, and there's mud on the floor. Your reader picks where to look and who to ask,
                  then guesses who did it before the book tells. It's never anything scary.
                </p>
                <PawTrail className="mt-auto w-full pb-8 pt-10 text-sun" />
              </div>
            </div>
          </section>

          <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:px-8 md:grid-cols-[7fr_4fr] md:gap-16 lg:py-24">
            <div>
              <p className="font-display text-[clamp(2.25rem,5.2vw,4.25rem)] font-semibold leading-[1.12] tracking-[-0.02em]">
                “Hello, little friends,” <HearWord word="croaked" className="decoration-[5px] underline-offset-8 hover:bg-white" />{' '}
                the frog kindly.
              </p>
              <h2 className="mt-8 text-2xl font-semibold">Stuck on a word? Click it.</h2>
              <p className="mt-2 max-w-[52ch] leading-relaxed">
                If your child is struggling to pronounce a word in their story, they can click it to hear the correct
                pronunciation. Go ahead, try “croaked.”
              </p>
            </div>
            <img
              src="/landing/sunflower.webp"
              alt="A green frog sits on a lily pad beside a tall sunflower."
              width={720}
              height={720}
              loading="lazy"
              className="w-full max-w-sm rounded-lg"
            />
          </section>

          <section className="bg-white">
            <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[5fr_7fr] md:gap-16 lg:py-24">
              <div>
                <h2 className="text-4xl font-semibold leading-[1.05] sm:text-5xl">
                  Then, 5 reading comprehension questions.
                </h2>
                <p className="mt-5 max-w-[40ch] leading-relaxed">
                  Every story ends with five, about the path your child chose. They encourage critical thinking: what
                  happened, why it happened, and how to solve the problem.
                </p>
                <p className="mt-4 max-w-[40ch] leading-relaxed">
                  In a mystery, they guess who did it first. That one is extra.
                </p>
              </div>
              <ol className="border-t-2 border-night">
                {QUESTIONS.map((q, i) => (
                  <li key={q.ask} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-night/25 py-4">
                    <span className="font-display text-3xl font-semibold leading-none" aria-hidden>
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-[16px] font-bold text-[#b23a17]">{q.label}</p>
                      <p className="text-xl leading-snug">{q.ask}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:px-8 md:grid-cols-[4fr_7fr] md:gap-16 lg:py-24">
            <img
              src="/landing/picnic.webp"
              alt="Lila hugs Moss on a picnic blanket under the stars, with Pip beside them."
              width={720}
              height={720}
              loading="lazy"
              className="w-full max-w-sm rounded-lg"
            />
            <div>
              <h2 className="text-5xl font-semibold leading-[0.98] tracking-[-0.02em] sm:text-6xl">
                The end. Now make theirs.
              </h2>
              <Link to="/new" className={`${CTA} mt-8`}>
                Make a story
              </Link>
            </div>
          </section>
        </main>

        <footer className="border-t-2 border-night">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-[16px] leading-relaxed sm:px-8 md:grid-cols-[7fr_4fr] md:gap-16">
            <div data-testid="privacy-note">
              <h2 className="text-xl font-semibold">A note on privacy</h2>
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
