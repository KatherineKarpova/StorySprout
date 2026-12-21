/**
 * Lila and Moss crossing the moon: the one image the whole site hangs on.
 * Used by the front page and by the signed-out bookshelf.
 *
 * Built like a hand-painted film: inked characters (cut from the sample
 * story's own pictures) over painted layers, near ones moving faster than far
 * ones. The paintings come from scripts/paint-backgrounds.py; the motion is
 * CSS (styles.css) and stops for readers who ask for less motion. No hooks,
 * so the static front page can prerender it.
 */

import { cn } from '@/lib/utils'

/**
 * The moon with the riders and Pip. Give it a width; it keeps its shape.
 * `takeoff` flies them up from the rooftops once, when the page opens.
 */
export function Flight({ takeoff, className }: { takeoff?: boolean; className?: string }) {
  return (
    <div className={cn('relative aspect-[10/9]', className)}>
      <img src="/art/moon.webp" alt="" width={760} height={760} className="absolute left-[11%] top-[1%] w-[75%]" />
      <div className={cn('absolute inset-0', takeoff && 'flight-takeoff')}>
        <img
          src="/art/riders.webp"
          alt="Lila, in a yellow raincoat, rides her gray cat Moss across the full moon."
          width={1086}
          height={964}
          className="flight-ride absolute left-0 top-[6%] w-full"
        />
        <img
          src="/art/pip.webp"
          alt="Pip the fairy flies ahead with a glowing star."
          width={396}
          height={426}
          className="flight-pip absolute -right-[3%] top-[3%] w-[23%] drop-shadow-[0_0_22px_rgba(255,225,105,0.65)]"
        />
      </div>
    </div>
  )
}

/** Sky, clouds and Lila's street, filling whatever box they are put in. */
export function NightBackdrop() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-night">
      <div className="absolute inset-0 bg-[url('/art/night.webp')] bg-cover bg-[8%_30%] lg:bg-[70%_30%]" />
      <img
        src="/art/clouds.webp"
        alt=""
        className="plane-far absolute bottom-[12%] left-1/2 w-full min-w-[1100px] max-w-none -translate-x-1/2"
      />
      <img
        src="/art/town.webp"
        alt=""
        className="absolute -bottom-px left-1/2 w-full min-w-[1100px] max-w-none -translate-x-1/2"
      />
    </div>
  )
}
