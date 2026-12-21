/**
 * The choose-your-own-adventure tree, as pure functions shared by the job
 * (validation, picture sheet) and the reader (paging, quiz).
 *
 * Nodes are in heap order: node 0 is the beginning; option 0 of node i leads
 * to node 2i+1 and option 1 to node 2i+2. Grade 1 has 3 nodes (one choice),
 * grades 2-3 have 7 (two choices). Every node is two pages; page j of node i
 * shows picture panel 2i+j. The 7-node sheet is a 4×4 grid: panels 0-13 are
 * the pages, 14 is the cover and 15 the ending picture.
 */

import type { ImageLayout, MysteryQuestion, Question, StoryNode, StoryRecord } from './catalog'

export const childrenOf = (node: number): [number, number] => [2 * node + 1, 2 * node + 2]

export const isEnding = (node: number, nodeCount: number) => 2 * node + 1 >= nodeCount

export const panelFor = (node: number, page: 0 | 1) => 2 * node + page

/**
 * A node's name for the writer: the choices that lead to it ("start", "1",
 * "1-2", ...). The writer drafts one branch to its end before starting the
 * next, so asking for heap order made its numbering drift: grade 2-3 trees
 * came back with 6 nodes, or with an ending where a choice belonged. A path
 * name says where a part goes, whatever order it is written in.
 */
export function nodeLabel(node: number): string {
  const steps: number[] = []
  for (let i = node; i > 0; i = Math.floor((i - 1) / 2)) steps.unshift(i % 2 === 1 ? 1 : 2)
  return steps.length ? steps.join('-') : 'start'
}

/** The node a writer's label names, or -1 if it names none in this tree. */
export function nodeForLabel(label: unknown, nodeCount: number): number {
  if (typeof label !== 'string') return -1
  const name = label.trim().toLowerCase().replace(/^part\s*/, '').replace(/^"|"$/g, '')
  if (name === 'start') return 0
  if (!/^[12](-[12])*$/.test(name)) return -1
  let node = 0
  for (const step of name.split('-')) {
    if (isEnding(node, nodeCount)) return -1
    node = childrenOf(node)[Number(step) - 1]
  }
  return node
}

/** Every node in reading order: each branch to its end before the next. */
export function nodesDepthFirst(nodeCount: number, node = 0): number[] {
  if (node >= nodeCount) return []
  if (isEnding(node, nodeCount)) return [node]
  const [a, b] = childrenOf(node)
  return [node, ...nodesDepthFirst(nodeCount, a), ...nodesDepthFirst(nodeCount, b)]
}

export function layoutForGrade(grade: number): Exclude<ImageLayout, ''> {
  return grade === 1 ? 'grid3x2' : 'grid4x4'
}

/**
 * The layout to show a story's sheet with. Normally the saved one; if a
 * story has a picture sheet and pages but no saved layout (a failed save
 * once dropped it), the grade decides it, since the layout follows the tree.
 */
export function effectiveLayout(s: Pick<StoryRecord, 'imageLayout' | 'imagePaths' | 'nodes' | 'grade'>): ImageLayout {
  if (s.imageLayout) return s.imageLayout
  return s.imagePaths?.[0] && s.nodes?.length ? layoutForGrade(s.grade) : ''
}

/** Pictures in a sheet: one per page, plus cover and ending for the big tree. */
export function panelCount(layout: ImageLayout): number {
  return layout === 'grid4x4' ? 16 : layout === 'grid3x2' ? 6 : 0
}

/** Bookshelf cover: the dedicated cover panel when the sheet has one. */
export const coverPanel = (layout: ImageLayout) => (layout === 'grid4x4' ? 14 : 0)

/** The picture on "The End", when the sheet has one. */
export const endPanel = (layout: ImageLayout) => (layout === 'grid4x4' ? 15 : undefined)

/** Node indices from the root, following `choices` (0 or 1 at each choice). */
export function pathFor(choices: number[], nodeCount: number): number[] {
  const path = [0]
  for (const c of choices) {
    const here = path[path.length - 1]
    if (isEnding(here, nodeCount)) break
    path.push(childrenOf(here)[c === 1 ? 1 : 0])
  }
  return path
}

/** Comprehension questions in the end quiz (a mystery adds its own question first). */
export const QUIZ_COMPREHENSION = 5

/**
 * Comprehension questions the writer gives node `node`, chosen so every
 * path from the beginning to an ending holds exactly QUIZ_COMPREHENSION:
 * grade 1 (3 nodes, paths of 2) gets 3 at the beginning and 2 at each
 * ending; grades 2-3 (7 nodes, paths of 3) get 1 at the beginning and 2 at
 * every other node.
 */
export function questionsForNode(node: number, nodeCount: number): number {
  if (nodeCount === 3) return node === 0 ? 3 : 2
  return node === 0 ? 1 : 2
}

/**
 * The end-of-story questions for the branch the child read: in a mystery,
 * first the mystery's own question ("Who did it?"), then up to five
 * comprehension questions in story order. Older stories wrote fewer
 * questions per node, so their quiz is shorter; their legacy phonics
 * questions are no longer asked.
 */
export function quizFor(nodes: StoryNode[], path: number[], mystery?: MysteryQuestion): Question[] {
  const onPath = path.map((i) => nodes[i]).filter(Boolean)
  const comprehension = onPath.flatMap((n) => n.comprehension ?? []).slice(0, QUIZ_COMPREHENSION)
  return mystery ? [mystery, ...comprehension] : comprehension
}
