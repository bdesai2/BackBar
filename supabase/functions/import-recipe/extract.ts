// Pure helpers for the import-recipe Edge Function (no Deno APIs, so they can be unit tested).

/** True for addresses a server-side fetch must never touch: loopback, private, link-local, metadata, multicast. */
export function isBlockedIp(ip: string): boolean {
  const v = ip.trim().toLowerCase()
  const m4 = v.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (m4) {
    const [a, b] = [Number(m4[1]), Number(m4[2])]
    if ([a, b, Number(m4[3]), Number(m4[4])].some((n) => n > 255)) return true
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0 && Number(m4[3]) === 0) ||
      (a === 198 && (b === 18 || b === 19))
    )
  }
  if (v.includes(':')) {
    const mapped = v.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/)
    if (mapped) return isBlockedIp(mapped[1])
    if (v === '::' || v === '::1') return true
    if (v.startsWith('::ffff:')) return true
    return /^f[cd]/.test(v) || /^fe[89ab]/.test(v) || v.startsWith('ff')
  }
  return true // not an address we understand
}

/** Hostnames that are never fetched. Only plain public DNS names are allowed. */
export function isBlockedHost(host: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, '')
  if (!h || h.length > 253) return true
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.lan')) return true
  if (h.startsWith('[') || /^[\d.]+$/.test(h)) return true // IP literals are refused outright
  return !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(h)
}

/** Parse and vet a user-supplied URL: https, default port, no credentials, public-looking host. Returns null if unacceptable. */
export function parseImportUrl(raw: unknown): URL | null {
  if (typeof raw !== 'string' || raw.length > 2000) return null
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'https:' || u.port !== '' || u.username || u.password) return null
  if (isBlockedHost(u.hostname)) return null
  return u
}

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))

function findRecipeNode(node: unknown): Record<string, unknown> | null {
  if (Array.isArray(node)) {
    for (const n of node) {
      const f = findRecipeNode(n)
      if (f) return f
    }
    return null
  }
  if (!node || typeof node !== 'object') return null
  const o = node as Record<string, unknown>
  const t = o['@type']
  if (t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))) return o
  return findRecipeNode(o['@graph'])
}

/** Flatten schema.org instructions (strings, HowToStep, HowToSection) to plain lines. */
function instructionLines(v: unknown): string[] {
  if (typeof v === 'string') return [v]
  if (Array.isArray(v)) return v.flatMap(instructionLines)
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    if (Array.isArray(o.itemListElement)) return instructionLines(o.itemListElement)
    if (typeof o.text === 'string') return [o.text]
    if (typeof o.name === 'string') return [o.name]
  }
  return []
}

const text = (v: unknown) => (typeof v === 'string' ? decode(v).replace(/\s+/g, ' ').trim() : '')

/**
 * Reduce a fetched page to the text a model needs: the schema.org Recipe block if the page has one,
 * otherwise the visible text. Capped so a huge page cannot blow the prompt.
 */
export function pageToRecipeText(html: string, max = 12000): string {
  const blocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
  for (const b of blocks) {
    try {
      const node = findRecipeNode(JSON.parse(b[1]))
      if (!node) continue
      const ingredients = (Array.isArray(node.recipeIngredient) ? node.recipeIngredient : []).map(text).filter(Boolean)
      const steps = instructionLines(node.recipeInstructions).map(text).filter(Boolean)
      if (ingredients.length === 0 && steps.length === 0) continue
      return [
        `Title: ${text(node.name)}`,
        `Description: ${text(node.description)}`,
        `Yield: ${Array.isArray(node.recipeYield) ? node.recipeYield.map(text).join(', ') : text(node.recipeYield)}`,
        `Ingredients:\n${ingredients.map((i: string) => `- ${i}`).join('\n')}`,
        `Instructions:\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
      ].join('\n').slice(0, max)
    } catch {
      /* not valid JSON: try the next block */
    }
  }
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
  const body = html
    .replace(/<(script|style|noscript|svg|nav|footer|header|form|iframe)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(p|div|li|h[1-6]|br|tr)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
  const lines = decode(body).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
  return `Title: ${text(title)}\n${lines.join('\n')}`.slice(0, max)
}
