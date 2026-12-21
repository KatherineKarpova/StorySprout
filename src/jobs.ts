/**
 * Background jobs, run by AppJobRoom (worker.ts).
 *
 * `generate-story` is the whole paid pipeline for one choose-your-own-
 * adventure story:
 *
 *   0. Picture library: a saved sheet with the same tree size and interests
 *      that this reader has not seen? Then reuse it and skip step 2.
 *   1. Claude writes the story tree + comprehension questions as JSON (an
 *      adventure or a mystery with its fixed answer; fitting the reused
 *      pictures when there are some)           → record shows text (illustrating)
 *   2. Gemini paints every panel as one grid → R2 (and into the library
 *      when the topics are all catalog interests) → panels           (ready)
 *
 * (A third step used to record each node's phonics word with Hope; phonics
 * questions were replaced by comprehension questions, so it is gone. Tapped
 * words are still read aloud through the `sayWord` action.)
 *
 * Each stage patches the story record, and RecordRoom pushes the patch to the
 * reader's open page over its WebSocket. Only step 1 is fatal: a story with
 * a missing picture or sound is still a story.
 */

import { appFiles } from 'deepspace/worker'
import type { ActionTools, Job, JobContext } from 'deepspace/worker'
import type { Env } from '../worker'
import { GENERATE_STORY_JOB, type GenerateStoryPayload } from './actions/index'
import { createActionTools } from './server/action-routes'
import type { ImageLayout, StoryRecord } from './story/catalog'
import {
  SYSTEM_PROMPT,
  buildUserPrompt,
  decodeDataUrl,
  extractJson,
  panelGridPrompt,
  parseStory,
  type ExistingPictures,
  type PanelScene,
  type StoryDraft,
} from './story/prompts'

/**
 * Claude Haiku 4.5. Haiku over Sonnet: Sonnet was ~60% of a story's cost.
 * 4.5 over 5.5: Haiku 5.5 reasons before answering and those tokens count
 * against max_tokens; on a grade 3 tree it spent the whole 20k budget
 * thinking and wrote nothing (90s, billed to the reader), and the proxy
 * ignores `thinking: disabled`. Haiku 4.5 does not reason unless asked:
 * measured on a live grade 3 prompt, 0 thinking tokens, ~4k output, 41s,
 * valid tree. parseStory's validation (one retry) catches a weaker draft.
 */
export const STORY_MODEL = 'claude-haiku-4-5'

/**
 * The one picture model, for new stories and for redraws. Google retires these:
 * gemini-3.1-flash-image-preview stopped working and every story came out with
 * no pictures. If that happens again, the server log names the replacement.
 */
export const PICTURE_MODEL = 'gemini-nano-banana-3'

/**
 * Sheet settings per layout: 2K for every story. Measured on the retired
 * gemini-3.1-flash-image-preview, not yet on PICTURE_MODEL: a 4×4 sheet at 2K costs ~$0.70, ~10× a 1K sheet (~$0.07),
 * but 1K panels (~256px) looked soft on half a page and the 1K model lost
 * track of panel order on 16-panel grids; at 2K both were fixed. Readers pay
 * (OWNER_PAYS in catalog.ts), so the cost is shown to them before they agree.
 */
const SHEETS: Record<Exclude<ImageLayout, ''>, { model: string; aspectRatio: string; imageSize?: string }> = {
  grid3x2: { model: PICTURE_MODEL, aspectRatio: '3:2', imageSize: '2K' },
  grid4x4: { model: PICTURE_MODEL, aspectRatio: '1:1', imageSize: '2K' },
}

const JOB_DEADLINE_MS = 8 * 60 * 1000

export async function runJob(job: Job, ctx: JobContext, env: Env): Promise<unknown> {
  if (job.type === GENERATE_STORY_JOB) {
    const p = job.payload as GenerateStoryPayload
    return generateStory(p, env, {
      tools: createActionTools(env, p.userId, ''),
      progress: (v, m) => ctx.progress(v, m),
      signal: ctx.signal,
      paidBy: 'owner',
    })
  }
  throw new Error(`Unknown job type: ${job.type}`)
}

interface LibraryRow {
  recordId: string
  data: {
    band: string
    interestsKey: string
    layout: string
    characters: string
    panels: PanelScene[]
    sheetPath: string
    uses?: number
  }
}

const bandFor = (grade: number) => (grade === 1 ? 'tree3' : 'tree7')
/**
 * Only stories made purely from catalog interests share pictures: typed ideas
 * and chosen characters can be personal, and library pictures would show
 * someone else's characters.
 */
const shareable = (p: GenerateStoryPayload) =>
  p.custom.length === 0 && (p.cast?.length ?? 0) === 0 && p.interests.length > 0
const interestsKey = (ids: string[]) => [...ids].sort().join('+')
/**
 * Library key for a story: mysteries keep their own sheets ("mystery:" in
 * front), since a mystery written to fit adventure pictures, or the other
 * way round, would not match them. Adventures keep the old key, so the
 * sheets already in the library stay usable.
 */
const libraryKey = (p: GenerateStoryPayload) =>
  (p.storyType === 'mystery' ? 'mystery:' : '') + interestsKey(p.interests)

/** A saved sheet for the same tree and interests that this reader has not seen. */
async function findLibrarySheet(tools: ActionTools, p: GenerateStoryPayload): Promise<LibraryRow | null> {
  if (!shareable(p)) return null
  const [lib, mine] = await Promise.all([
    tools.query('picture_library', {
      where: { band: bandFor(p.grade), interestsKey: libraryKey(p) },
      limit: 50,
    }),
    tools.query('stories', { where: { createdBy: p.userId }, limit: 200 }),
  ])
  if (!lib.success || !mine.success) return null
  const seen = new Set(
    (mine.data as { records: { data: { libraryId?: string } }[] }).records
      .map((r) => r.data.libraryId)
      .filter(Boolean),
  )
  const fresh = (lib.data as unknown as { records: LibraryRow[] }).records.filter(
    (r) => r.data.sheetPath && !seen.has(r.recordId),
  )
  return fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : null
}

/**
 * Who runs the pipeline and who pays: the job (owner's credits, owner JWT) or
 * the `writeMyStory` action (the reader's own credits, their JWT, only after
 * they agreed). Same steps either way.
 */
export interface StoryRun {
  tools: ActionTools
  progress: (value: number, message?: string) => void
  signal: AbortSignal
  paidBy: 'owner' | 'reader'
}

const OUT_OF_CREDITS = /insufficient_credits|out of credits|credits/i

/** Remember (per UTC day) that the owner's credits ran out, so the next
 *  story offers the reader's own credits instead of failing again. */
export const ownerOutKey = (day: string) => `owner-out-${day}`
async function markOwnerOut(tools: ActionTools) {
  const day = new Date().toISOString().slice(0, 10)
  await tools.create('usage', { userId: 'owner', day, kind: 'owner_out' }, ownerOutKey(day))
}

export async function generateStory(p: GenerateStoryPayload, env: Env, run: StoryRun) {
  const { tools } = run
  const privateFiles = appFiles(env, { scope: 'self', userId: p.userId })
  const deadline = Date.now() + JOB_DEADLINE_MS
  const patch = async (data: Partial<StoryRecord>) => {
    const r = await tools.update('stories', p.storyId, data)
    if (!r.success) console.error(`[story ${p.storyId}] record update failed: ${r.error}`)
    return r.success
  }
  const checkAlive = () => {
    if (run.signal.aborted) throw new Error('Canceled')
    if (Date.now() > deadline) throw new Error('Took too long')
  }

  // ── 0 + 1. Library lookup, then the words ─────────────────────────────────
  let draft: StoryDraft
  let reused: LibraryRow | null = null
  try {
    run.progress(0.05, 'writing')
    await patch({ status: 'writing', progressMessage: 'Writing your adventure…' })
    reused = await findLibrarySheet(tools, p)
    const existing: ExistingPictures | undefined = reused
      ? { characters: reused.data.characters, panels: reused.data.panels }
      : undefined
    draft = await writeStory(tools, p, existing)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[story ${p.storyId}] writing failed: ${message}`)
    const outOfCredits = OUT_OF_CREDITS.test(message)
    if (outOfCredits && run.paidBy === 'owner') await markOwnerOut(tools)
    await patch({
      status: 'failed',
      progressMessage: '',
      error: !outOfCredits
        ? 'The story writer got stuck. Please try a new story.'
        : run.paidBy === 'owner'
          ? "StorySprout's free stories are used up for now. Tap Try again to make it with your own DeepSpace credits."
          : 'Your DeepSpace account is out of credits, so this story could not be made.',
    })
    throw err
  }
  checkAlive()
  if (reused) {
    console.info(`[story ${p.storyId}] reusing library sheet ${reused.recordId}`)
    await tools.update('picture_library', reused.recordId, { uses: (reused.data.uses ?? 0) + 1 })
  }
  // The story's text must be saved before anything else is spent on it:
  // a story whose words did not save must not go on to (paid) pictures.
  const saved = await patch({
    title: draft.title,
    storyType: p.storyType ?? 'adventure',
    nodes: draft.nodes,
    ...(draft.mystery ? { mystery: draft.mystery } : {}),
    imageLayout: draft.layout,
    imageAlts: draft.panels.map((pn) => pn.alt),
    // Kept so the owner can redraw the pictures at 2K later (redrawPictures).
    characters: draft.characters,
    scenes: draft.panels.map((pn) => pn.scene),
    imagePaths: reused ? [reused.data.sheetPath] : [],
    libraryId: reused?.recordId ?? '',
    wordCount: draft.wordCount,
    // Reused pictures are already painted, so the story is ready to read.
    status: reused ? 'ready' : 'illustrating',
    progressMessage: reused ? '' : 'Painting the pictures…',
  })
  if (!saved) {
    await patch({ status: 'failed', progressMessage: '', error: 'The story could not be saved. Please try a new story.' })
    throw new Error('story text could not be saved')
  }
  run.progress(reused ? 1 : 0.4, reused ? 'ready' : 'illustrating')

  // ── 2. One grid image of every panel (a failure leaves none) ─────────────
  if (!reused) {
    try {
      const sheet = SHEETS[draft.layout]
      const r = await tools.integration<{ base64Images: string[] }>('gemini/generate-image', {
        ...sheet,
        prompt: panelGridPrompt(
          draft.characters,
          draft.panels.map((pn) => pn.scene),
          draft.layout,
        ),
      })
      if (!r.success) throw new Error(r.error)
      const first = r.data.base64Images?.[0]
      if (!first) throw new Error('no image returned')
      const { bytes, type } = decodeDataUrl(first, 'image/png')
      const ext = type.includes('jpeg') ? 'jpg' : type.split('/')[1] || 'png'
      const blob = new Blob([bytes], { type })
      if (shareable(p)) {
        // Library sheets live in the app's public files so any reader's story
        // can reuse them; they show catalog topics only, nothing personal.
        const stored = await appFiles(env, { scope: 'app', userId: p.userId }).upload(blob, {
          key: `library/${p.storyId}.${ext}`,
          name: `pictures.${ext}`,
        })
        const entry = await tools.create('picture_library', {
          band: bandFor(p.grade),
          interestsKey: libraryKey(p),
          layout: draft.layout,
          characters: draft.characters,
          panels: draft.panels,
          sheetPath: stored.path,
          sourceStoryId: p.storyId,
          uses: 1,
        })
        await patch({
          imagePaths: [stored.path],
          libraryId: entry.success ? (entry.data as { recordId: string }).recordId : '',
        })
      } else {
        const stored = await privateFiles.upload(blob, {
          key: `stories/${p.storyId}/pictures.${ext}`,
          name: `pictures.${ext}`,
        })
        await patch({ imagePaths: [stored.path] })
      }
    } catch (err) {
      console.error(`[story ${p.storyId}] picture sheet failed: ${String(err)}`)
      if (run.paidBy === 'owner' && OUT_OF_CREDITS.test(String(err))) await markOwnerOut(tools)
    }
    checkAlive()
    await patch({ status: 'ready', progressMessage: '' })
    run.progress(1, 'ready')
  }

  return { storyId: p.storyId, reusedPictures: !!reused }
}

/** Ask Claude for the story; one retry when the JSON does not validate. */
async function writeStory(
  tools: ActionTools,
  p: GenerateStoryPayload,
  existing?: ExistingPictures,
): Promise<StoryDraft> {
  const messages: { role: 'user' | 'assistant'; content: string }[] = [
    { role: 'user', content: buildUserPrompt({ ...p, storyType: p.storyType ?? 'adventure', cast: p.cast ?? [] }, existing) },
  ]
  let lastError = ''
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await tools.integration<unknown>('anthropic/chat-completion', {
      model: STORY_MODEL,
      // A 7-node tree is ~4k tokens of JSON; Haiku 4.5 spends none on reasoning.
      max_tokens: 16000,
      temperature: 0.9,
      system: SYSTEM_PROMPT,
      messages,
    })
    if (!r.success) {
      const code = (r as { code?: string }).code ?? 'error'
      throw new Error(`Claude call failed [${code}]: ${r.error}`)
    }
    const text = replyText(r.data)
    try {
      return parseStory(extractJson(text), p.grade, existing, p.cast ?? [], p.storyType ?? 'adventure')
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err)
      // Logged so a recurring validation failure (each retry is a paid call)
      // shows up in `deepspace logs`, not only when both attempts fail.
      console.warn(`[story ${p.storyId}] draft ${attempt + 1} rejected: ${lastError}`)
      messages.push(
        { role: 'assistant', content: text },
        {
          role: 'user',
          content: `That JSON was not usable (${lastError}). Reply again with only the corrected JSON object.`,
        },
      )
    }
  }
  throw new Error(`Story JSON invalid after retry: ${lastError}`)
}

/** Text out of an Anthropic Messages reply (or an OpenAI-shaped one, defensively). */
export function replyText(data: unknown): string {
  const d = (data ?? {}) as Record<string, unknown>
  if (Array.isArray(d.content)) {
    return d.content
      .map((b) => ((b as { type?: string }).type === 'text' ? String((b as { text?: unknown }).text ?? '') : ''))
      .join('')
  }
  if (typeof d.content === 'string') return d.content
  const choice = (d.choices as { message?: { content?: string } }[] | undefined)?.[0]
  if (choice?.message?.content) return choice.message.content
  if (typeof d.text === 'string') return d.text
  throw new Error('Unrecognized reply shape from the story writer.')
}
