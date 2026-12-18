/** Muddy paw prints walking off the edge: the clue in the mystery block. */

const PRINTS: [x: number, y: number, turn: number][] = [
  [34, 196, 62],
  [92, 150, 58],
  [140, 172, 70],
  [204, 122, 60],
  [254, 142, 68],
  [318, 88, 55],
  [366, 104, 62],
  [428, 46, 52],
]

export function PawTrail({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 470 235" className={className} aria-hidden="true" focusable="false">
      {PRINTS.map(([x, y, turn], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`} fill="currentColor">
          <path d="M0 -3 C8 -3 15 6 15 13 C15 20 8 20 0 18 C-8 20 -15 20 -15 13 C-15 6 -8 -3 0 -3 Z" />
          <ellipse cx="-15" cy="-5" rx="4.6" ry="6.8" transform="rotate(-28 -15 -5)" />
          <ellipse cx="-5.6" cy="-14" rx="4.9" ry="7.4" transform="rotate(-8 -5.6 -14)" />
          <ellipse cx="5.6" cy="-14" rx="4.9" ry="7.4" transform="rotate(8 5.6 -14)" />
          <ellipse cx="15" cy="-5" rx="4.6" ry="6.8" transform="rotate(28 15 -5)" />
        </g>
      ))}
    </svg>
  )
}
