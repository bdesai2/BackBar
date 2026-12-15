export interface LogEntry {
  recipe_id: string
  made_count: number
  last_made_at: string
  rating: number | null
}

/** What to say about a recipe's testing status. Only custom (AI-made or imported) recipes start untested. */
export function testedLabel(kind: string, entry: LogEntry | undefined): string | null {
  if (kind !== 'custom') return null
  if (!entry) return 'Untested'
  return entry.rating ? `Tested · ${'★'.repeat(entry.rating)}` : 'Tested'
}

export const madeLabel = (entry: LogEntry | undefined): string | null =>
  entry ? (entry.made_count === 1 ? 'Made once' : `Made ${entry.made_count} times`) : null

export function lastMadeLabel(entry: LogEntry | undefined, now = new Date()): string | null {
  if (!entry) return null
  const days = Math.floor((now.getTime() - new Date(entry.last_made_at).getTime()) / 86_400_000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return `${days} days ago`
}
