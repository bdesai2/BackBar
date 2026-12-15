export interface LogEntry {
  recipe_id: string
  made_count: number
  last_made_at: string | null
  rating: number | null
  is_favorite: boolean
  want_to_try: boolean
}

export const isMade = (entry: LogEntry | undefined): entry is LogEntry => !!entry && entry.made_count > 0

/** What to say about a recipe's testing status. Only custom (AI-made or imported) recipes start untested. */
export function testedLabel(kind: string, entry: LogEntry | undefined): string | null {
  if (kind !== 'custom') return null
  if (!isMade(entry)) return 'Untested'
  return entry.rating ? `Tested · ${'★'.repeat(entry.rating)}` : 'Tested'
}

export const madeLabel = (entry: LogEntry | undefined): string | null =>
  isMade(entry) ? (entry.made_count === 1 ? 'Made once' : `Made ${entry.made_count} times`) : null

export function lastMadeLabel(entry: LogEntry | undefined, now = new Date()): string | null {
  if (!isMade(entry) || !entry.last_made_at) return null
  const days = Math.floor((now.getTime() - new Date(entry.last_made_at).getTime()) / 86_400_000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return `${days} days ago`
}

/** The "My drinks" filters. A recipe passes when it matches any selected one. */
export const MINE_FILTERS = [
  { id: 'made', label: 'Made' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'wantToTry', label: 'Want to try' },
  { id: 'topRated', label: 'Top rated' },
] as const
export type MineFilter = (typeof MINE_FILTERS)[number]['id']

export const TOP_RATED_MIN = 4

export function matchesMine(entry: LogEntry | undefined, mine: MineFilter[]): boolean {
  if (mine.length === 0) return true
  if (!entry) return false
  return mine.some((m) => {
    if (m === 'made') return isMade(entry)
    if (m === 'favorites') return entry.is_favorite
    if (m === 'wantToTry') return entry.want_to_try
    return (entry.rating ?? 0) >= TOP_RATED_MIN
  })
}

/** Reads ?mine=made,favorites from the URL, ignoring anything unknown. */
export function parseMine(value: string | null): MineFilter[] {
  const known = new Set<string>(MINE_FILTERS.map((f) => f.id))
  return (value ?? '').split(',').filter((v): v is MineFilter => known.has(v))
}
