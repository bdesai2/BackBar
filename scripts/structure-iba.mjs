// Turns data/iba/raw.json into data/iba/structured.json using the rules in data/iba/ingredient-rules.json.
// Writes data/iba/unmapped.txt for any ingredient line no rule covers. Usage: node scripts/structure-iba.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const raw = JSON.parse(readFileSync('data/iba/raw.json', 'utf8'))
const rules = JSON.parse(readFileSync('data/iba/ingredient-rules.json', 'utf8')).map((r) => ({ ...r, re: new RegExp(r.match, 'i') }))
const ML_PER_OZ = 29.5735

const UNITS = { ml: 'ml', cl: 'cl', dash: 'dash', dashes: 'dash', drop: 'drop', drops: 'drop', tsp: 'tsp', teaspoon: 'tsp', tablespoon: 'tbsp', tbsp: 'tbsp', pcs: 'ea', pc: 'ea', 'bar spoon': 'barspoon', 'barspoon': 'barspoon', leaves: 'ea' }
const round = (n) => Math.round(n * 100) / 100

function parseLine(line) {
  const clean = line.replace(/\s+/g, ' ').trim()
  const m = clean.match(/^(?:of\s+)?(\d+(?:[.,]\d+)?(?:\s*to\s*\d+)?|\d+\/\d+)?\s*(ml|cl|dashes|dash|drops|drop|tsp|teaspoon|tablespoon|tbsp|pcs|pc|bar ?spoon|barspoon|leaves)?\s*(.*)$/i)
  let amount = m[1] ? parseFloat(m[1].replace(',', '.')) : null
  let unit = m[2] ? UNITS[m[2].toLowerCase().replace(' ', ' ')] || m[2].toLowerCase() : null
  const name = m[3].trim()
  if (unit === 'ml') { amount = round(amount / ML_PER_OZ); unit = 'oz' }
  else if (unit === 'cl') { amount = round((amount * 10) / ML_PER_OZ); unit = 'oz' }
  if (amount == null) {
    amount = 1
    unit = /dash/i.test(clean) ? 'dash' : /drop/i.test(clean) ? 'drop' : /top|fill|splash|pinch/i.test(clean) ? 'top' : 'ea'
  } else if (!unit && amount >= 15) {
    // "90 Fresh Pineapple Juice": a bare large number on IBA's site is millilitres
    amount = round(amount / ML_PER_OZ); unit = 'oz'
  }
  if (!unit) unit = 'ea'
  return { amount, unit, text: name || clean, source: clean }
}

const unmapped = new Set()
const out = raw.map((r) => {
  // the site splits "Maraschino Luxardo" over two lines; the second line is just a brand
  const ingredients = r.ingredients.filter((l) => !/^luxardo$/i.test(l.trim())).map((line) => {
    const p = parseLine(line)
    const rule = rules.find((x) => x.re.test(p.source))
    if (!rule) unmapped.add(p.source)
    return { ...p, generic_type: rule ? rule.type : null, optional: /optional|up to taste|to serve on the side/i.test(line) || (rule?.optional ?? false) }
  })
  return { ...r, ingredients }
})
writeFileSync('data/iba/structured.json', JSON.stringify(out, null, 2))
writeFileSync('data/iba/unmapped.txt', [...unmapped].sort().join('\n'))
console.log('recipes', out.length, 'unmapped lines', unmapped.size)
