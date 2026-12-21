/**
 * Theme catalog. StorySprout ships one theme, `moonlight` (src/themes.css).
 * Color values live in themes.css — this file is metadata only.
 */

export const THEMES = [
  {
    id: 'moonlight',
    label: 'Moonlight',
    description: 'A hand-painted night flight: ultramarine, moon yellow, morning blue and rose.',
  },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

/** Read the currently active theme id from <html data-theme>. */
export function getActiveTheme(): ThemeId {
  if (typeof document === 'undefined') return 'moonlight'
  const id = document.documentElement.getAttribute('data-theme') as ThemeId | null
  return id ?? 'moonlight'
}

/** Look up a theme entry by id, or fall back to the first theme. */
export function getTheme(id: string) {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}
