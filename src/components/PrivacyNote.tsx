/**
 * The plain-language privacy note, shown on the front page and beside the
 * character form. One copy, so the two can never disagree. Keep it true: it
 * names every service the pipeline sends text to (src/jobs.ts, story/voice.ts)
 * and who can read a story (schemas/stories-schema.ts: its owner and admins).
 */

export function PrivacyNote({ className }: { className?: string }) {
  return (
    <p className={className}>
      What you type about a character, such as a name, age or looks, is sent to the AI services that write, draw and
      voice the story: Anthropic, Google and ElevenLabs. Other readers can't see your stories; only you and
      StorySprout's administrator can. You can delete a story and its pictures whenever you like. A first name or
      nickname is plenty, so please leave out last names, addresses and schools.
    </p>
  )
}
