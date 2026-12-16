import { describe, expect, it } from 'vitest'
import { encode } from 'uqr'
import type { Placements } from '../engine'
import { qrPath } from './QrCode'
import { compatibility } from '../engine'
import { computeStats, countPlacements, dedupeGuests, dominantSins, matchReason, toGuest, topMatches, type Guest } from './stats'
import { DEFAULT_PARTY, cleanCode, cleanName, normalizeParty, parseCode, quizUrl } from './validate'

let n = 0
function guest(name: string, code: string): Guest {
  const g = toGuest(`id${n++}`, { name, code })
  if (!g) throw new Error(`bad fixture ${name} ${code}`)
  return g
}

describe('validate', () => {
  it('normalises party ids against the rules', () => {
    expect(normalizeParty('')).toBe(DEFAULT_PARTY)
    expect(normalizeParty(undefined)).toBe('main')
    expect(normalizeParty(' Main ')).toBe('main')
    expect(normalizeParty('test-smoke')).toBe('test-smoke')
    expect(normalizeParty('a'.repeat(32))).toBe('a'.repeat(32))
    expect(normalizeParty('a'.repeat(33))).toBeNull()
    expect(normalizeParty('no spaces')).toBeNull()
    expect(normalizeParty('under_score')).toBeNull()
    expect(normalizeParty('../x')).toBeNull()
  })

  it('cleans and clamps names', () => {
    expect(cleanName('  Heline  ')).toBe('Heline')
    expect(cleanName('Mary   Jane\n')).toBe('Mary Jane')
    expect(cleanName('   ')).toBeNull()
    expect(cleanName(null)).toBeNull()
    expect(cleanName('a\u0000b')).toBe('ab')
    expect(cleanName('x'.repeat(40))).toBe('x'.repeat(24))
    // trailing space after the clamp is trimmed
    expect(cleanName('a'.repeat(23) + ' bcd')).toBe('a'.repeat(23))
  })

  it('never splits an emoji when clamping and stays within 24 UTF-16 units', () => {
    const out = cleanName('😴'.repeat(20))!
    expect(out).toBe('😴'.repeat(12))
    expect(out.length).toBeLessThanOrEqual(24)
    expect(cleanName('a' + '👑'.repeat(12))).toBe('a' + '👑'.repeat(11))
  })

  it('accepts only decodable result codes', () => {
    expect(cleanCode('PEW-y')).toBe('PEW-y')
    expect(cleanCode(' PGS ')).toBe('PGS')
    expect(cleanCode('pew-y')).toBeNull()
    expect(cleanCode('PEZ')).toBeNull()
    expect(cleanCode('PEW-q')).toBeNull()
    expect(cleanCode('PEWS')).toBeNull()
    expect(cleanCode('')).toBeNull()
    expect(parseCode(' PEW')).toBeNull() // wire codes must already be canonical
    expect(parseCode(42)).toBeNull()
    expect(parseCode('UUS-x')).toEqual({ sun: 'gluttony', moon: 'gluttony', rising: 'sloth', birthOrder: 'only' })
  })

  it('builds the quiz URL from origin + path with a #/ hash', () => {
    expect(quizUrl({ origin: 'https://sfettes.github.io', pathname: '/heline-bday-party-2026/' }))
      .toBe('https://sfettes.github.io/heline-bday-party-2026/#/')
  })
})

describe('toGuest / dedupe', () => {
  it('drops malformed docs', () => {
    expect(toGuest('a', undefined)).toBeNull()
    expect(toGuest('a', { name: '', code: 'PEW' })).toBeNull()
    expect(toGuest('a', { name: 'Zoe', code: 'XYZ' })).toBeNull()
    expect(toGuest('a', { name: 7, code: 'PEW' })).toBeNull()
    expect(toGuest('a', { name: 'Zoe', code: 'PEW-o' }, 5)).toMatchObject({ id: 'a', name: 'Zoe', at: 5, p: { sun: 'pride', moon: 'envy', rising: 'wrath' } })
  })

  it('collapses the same name + code posted twice, keeping the first', () => {
    const a = guest('Zoe', 'PEW'), b = guest('zoe', 'PEW'), c = guest('Zoe', 'PES')
    expect(dedupeGuests([a, b, c]).map((g) => g.id)).toEqual([a.id, c.id])
  })
})

describe('stats', () => {
  const room = [guest('A', 'PEW'), guest('B', 'PGW'), guest('C', 'WGW'), guest('D', 'SLU')]

  it('counts each placement', () => {
    const c = countPlacements(room)
    expect(c.sun).toMatchObject({ pride: 2, wrath: 1, sloth: 1, greed: 0 })
    expect(c.moon).toMatchObject({ greed: 2, envy: 1, lust: 1 })
    expect(c.rising).toMatchObject({ wrath: 3, gluttony: 1 })
    for (const p of ['sun', 'moon', 'rising'] as const) {
      expect(Object.values(c[p]).reduce((a, b) => a + b, 0)).toBe(room.length)
    }
  })

  it('finds dominant sins, keeping ties and nothing when empty', () => {
    const d = dominantSins(countPlacements(room))
    expect(d.sun).toEqual(['pride'])
    expect(d.rising).toEqual(['wrath'])
    expect(dominantSins(countPlacements([guest('A', 'PEW'), guest('B', 'GEW')])).sun).toEqual(['pride', 'greed'])
    expect(dominantSins(countPlacements([])).moon).toEqual([])
  })

  it('computeStats bundles counts and dominant sins', () => {
    const s = computeStats(room)
    expect(s.total).toBe(4)
    expect(s.dominant.rising).toEqual(['wrath'])
    expect(computeStats([]).total).toBe(0)
  })
})

describe('topMatches', () => {
  // Score = number of matching placements / 3, so the outcome is easy to reason about.
  const same = (a: Placements, b: Placements) => (['sun', 'moon', 'rising'] as const).filter((p) => a[p] === b[p]).length / 3

  it('ranks the best three others, ties in arrival order', () => {
    const g = [guest('A', 'PEW'), guest('B', 'SLU'), guest('C', 'PEG'), guest('D', 'GGG'), guest('E', 'PGG'), guest('F', 'PEW')]
    const m = topMatches(g[0], g, 3, same)
    expect(m.map((x) => x.guest.name)).toEqual(['F', 'C', 'E'])
    expect(m[0].score).toBe(1)
    expect(topMatches(g[0], [g[0]], 3, same)).toEqual([])
    expect(topMatches(g[0], g.slice(0, 2), 3, same)).toHaveLength(1)
  })

  it('never matches someone with a repost of themselves', () => {
    const a = guest('Zoe', 'PEW'), b = guest('zoe', 'PES'), c = guest('Max', 'SLU')
    expect(topMatches(a, [a, b, c], 3, same).map((x) => x.guest.name)).toEqual(['Max'])
  })

  it('uses the real compatibility() by default and is symmetric in score', () => {
    const a = guest('A', 'PLS'), b = guest('B', 'LUL')
    expect(topMatches(a, [a, b])[0].score).toBe(compatibility(a.p, b.p).score)
    expect(topMatches(b, [a, b])[0].score).toBe(topMatches(a, [a, b])[0].score)
  })
})

describe('matchReason', () => {
  const p = (code: string) => guest('x', code).p

  it('explains via the strongest placement, with its written note', () => {
    // Moon pride×lust .93 is the strongest part and has a note.
    const r = matchReason(p('PPP'), p('LLL'))
    expect(r.placement).toBe('moon')
    expect([r.a, r.b]).toEqual(['pride', 'lust'])
    expect(r.note).toMatch(/adored/)
    expect(r.shared).toEqual([])
  })

  it('lists other placements where both have the same sin', () => {
    const r = matchReason(p('WLS'), p('WUS'))
    expect(r.placement).toBe('moon') // lust×gluttony .93
    expect(r.shared).toEqual(['sun', 'rising'])
  })

  it('always has a note, falling back when the pair has none', () => {
    const letters = 'PGLEWUS'
    for (const x of letters) for (const y of letters) {
      const r = matchReason(p(x + x + x), p(y + y + y))
      expect(r.note.length, `${x}${y}`).toBeGreaterThan(10)
    }
  })
})

describe('qrPath', () => {
  it('covers exactly the dark modules', () => {
    const qr = encode('https://example.com/#/', { border: 4 })
    const d = qrPath(qr.data)
    const area = [...d.matchAll(/h(\d+)/g)].reduce((a, m) => a + Number(m[1]), 0)
    const dark = qr.data.flat().filter(Boolean).length
    expect(area).toBe(dark)
    expect(qr.data[0].every((x) => !x)).toBe(true) // quiet zone
  })
})
