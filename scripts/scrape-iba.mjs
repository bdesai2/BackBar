// Scrapes the IBA official cocktail list into data/iba/raw.json (text only; no images).
// Usage: node scripts/scrape-iba.mjs   (polite: 1 request at a time, 400ms apart)
import { writeFileSync } from 'node:fs'

const BASE = 'https://iba-world.com'
const UA = { 'User-Agent': 'Mozilla/5.0 (home-bar recipe import; personal use)' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const get = async (url) => {
  const res = await fetch(url, { headers: UA })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.text()
}
const decode = (s) =>
  s.replace(/&#8211;/g, '–').replace(/&#8217;|&rsquo;/g, "'").replace(/&#8220;|&#8221;/g, '"')
   .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim()
const text = (html) => decode(html.replace(/<[^>]*>/g, '\n')).split('\n').map((l) => l.trim()).filter(Boolean)

// 1. collect cocktail URLs from the paginated list
const urls = new Set()
for (let page = 1; page <= 12; page++) {
  const url = page === 1 ? `${BASE}/cocktails/all-cocktails/` : `${BASE}/cocktails/all-cocktails/page/${page}/`
  let html
  try { html = await get(url) } catch { break }
  const found = [...html.matchAll(/href="(https:\/\/iba-world\.com\/iba-cocktail\/[^"/]+\/)"/g)].map((m) => m[1])
  if (found.length === 0) break
  found.forEach((u) => urls.add(u))
  await sleep(400)
}
console.log('cocktail urls:', urls.size)

// 2. parse each page
const out = []
for (const url of urls) {
  const slug = url.split('/').filter(Boolean).pop()
  const html = await get(url)
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '').replace(/\s*[–-]\s*IBA\s*$/, '')
  const lines = text(html)
  // the recipe block is the "Ingredients" heading that is followed by "Method" shortly after
  const i = lines.findIndex((l, k) => l === 'Ingredients' && lines.slice(k + 1, k + 16).includes('Method'))
  const m = lines.indexOf('Method', i)
  const g = lines.indexOf('Garnish', m)
  const stop = lines.indexOf('MOST VIEWED COCKTAILS', g)
  const ingredients = i < 0 ? [] : lines.slice(i + 1, m)
  const method = i < 0 ? [] : lines.slice(m + 1, g < 0 ? m + 6 : g)
  const garnish = g < 0 ? [] : lines.slice(g + 1, stop < 0 ? g + 3 : stop)
  const cat = (html.match(new RegExp(`iba-cocktail-([a-z-]+?)-${slug}-`)) || [])[1] || null
  out.push({ slug, name: title, category: cat, url, ingredients, method, garnish })
  await sleep(400)
}
writeFileSync('data/iba/raw.json', JSON.stringify(out, null, 2))
console.log('wrote', out.length)
