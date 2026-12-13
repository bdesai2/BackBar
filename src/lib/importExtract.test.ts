import { describe, it, expect } from 'vitest'
import { isBlockedHost, isBlockedIp, pageToRecipeText, parseImportUrl } from '../../supabase/functions/import-recipe/extract'

describe('isBlockedIp', () => {
  it.each([
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '0.0.0.0', '100.64.0.1',
    '224.0.0.1', '::1', '::', 'fc00::1', 'fd12::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', '999.1.1.1', 'nonsense',
  ])('blocks %s', (ip) => expect(isBlockedIp(ip)).toBe(true))
  it.each(['8.8.8.8', '93.184.216.34', '172.32.0.1', '2606:4700:4700::1111'])('allows %s', (ip) => expect(isBlockedIp(ip)).toBe(false))
})

describe('parseImportUrl', () => {
  it('accepts a normal https recipe link', () => {
    expect(parseImportUrl('https://www.example.com/recipes/old-fashioned?x=1')?.hostname).toBe('www.example.com')
  })
  it.each([
    'http://example.com/a', 'ftp://example.com/a', 'file:///etc/passwd', 'javascript:alert(1)', 'https://localhost/a',
    'https://127.0.0.1/a', 'https://[::1]/a', 'https://169.254.169.254/latest/meta-data', 'https://2130706433/a',
    'https://example.com:8443/a', 'https://user:pw@example.com/a', 'https://intranet/a', 'https://db.internal/a',
    'https://printer.local/a', 'not a url', '', 'https://' + 'a'.repeat(300) + '.com',
  ])('rejects %s', (u) => expect(parseImportUrl(u)).toBeNull())
  it('rejects non-strings and very long input', () => {
    expect(parseImportUrl(undefined)).toBeNull()
    expect(parseImportUrl('https://example.com/' + 'a'.repeat(2000))).toBeNull()
  })
  it('isBlockedHost refuses IP literals and single labels', () => {
    expect(isBlockedHost('10.0.0.1')).toBe(true)
    expect(isBlockedHost('intranet')).toBe(true)
    expect(isBlockedHost('cocktails.example.org')).toBe(false)
  })
})

describe('pageToRecipeText', () => {
  const ld = (o: unknown) => `<html><head><title>T</title><script type="application/ld+json">${JSON.stringify(o)}</script></head><body><p>noise</p></body></html>`

  it('uses the schema.org Recipe block when the page has one', () => {
    const t = pageToRecipeText(ld({
      '@context': 'https://schema.org', '@type': 'Recipe', name: 'Old Fashioned &amp; Co', recipeYield: '1',
      recipeIngredient: ['2 oz bourbon', '1 sugar cube'],
      recipeInstructions: [{ '@type': 'HowToStep', text: 'Muddle.' }, { '@type': 'HowToSection', itemListElement: [{ '@type': 'HowToStep', text: 'Stir.' }] }],
    }))
    expect(t).toContain('Title: Old Fashioned & Co')
    expect(t).toContain('- 2 oz bourbon')
    expect(t).toContain('1. Muddle.')
    expect(t).toContain('2. Stir.')
    expect(t).not.toContain('noise')
  })
  it('finds a Recipe inside @graph', () => {
    const t = pageToRecipeText(ld({ '@graph': [{ '@type': 'WebPage' }, { '@type': ['Recipe', 'Thing'], name: 'Daiquiri', recipeIngredient: ['2 oz rum'], recipeInstructions: 'Shake.' }] }))
    expect(t).toContain('Daiquiri')
    expect(t).toContain('1. Shake.')
  })
  it('falls back to visible text and drops scripts and styles', () => {
    const t = pageToRecipeText('<html><head><title>Mule</title><style>.a{}</style></head><body><script>evil()</script><h1>Mule</h1><ul><li>2 oz vodka</li><li>Ginger beer</li></ul></body></html>')
    expect(t).toContain('2 oz vodka')
    expect(t).toContain('Ginger beer')
    expect(t).not.toContain('evil')
    expect(t).not.toContain('.a{}')
  })
  it('survives broken JSON-LD and caps the length', () => {
    const t = pageToRecipeText('<script type="application/ld+json">{oops</script><body>' + 'word '.repeat(10000) + '</body>', 500)
    expect(t.length).toBeLessThanOrEqual(500)
  })
})
