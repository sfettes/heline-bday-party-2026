import { COMPAT } from '../content/compat'
import { PLACEMENTS, SIN_IDS, type PairKey, type Placement, type SinId } from '../content/types'
import { compatibility, type Placements } from '../engine'
import { cleanName, parseCode } from './validate'

/** One validated wall entry. */
export interface Guest {
  id: string
  name: string
  code: string
  p: Placements
  /** ms since epoch; server estimate for pending writes, 0 if unknown. */
  at: number
}

/** Turn a raw Firestore doc into a Guest; null if it doesn't validate. */
export function toGuest(id: string, data: Record<string, unknown> | undefined, at = 0): Guest | null {
  if (!data) return null
  const name = typeof data.name === 'string' ? cleanName(data.name) : null
  const r = parseCode(data.code)
  if (!name || !r) return null
  return { id, name, code: data.code as string, p: { sun: r.sun, moon: r.moon, rising: r.rising }, at }
}

/** Same name (case-insensitive) + same code = the same person posting twice; keep the first. */
export function dedupeGuests(guests: Guest[]): Guest[] {
  const seen = new Set<string>()
  return guests.filter((g) => {
    const k = `${g.name.toLowerCase()}|${g.code}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

export type Counts = Record<Placement, Record<SinId, number>>

export function countPlacements(guests: Guest[]): Counts {
  const counts = Object.fromEntries(
    PLACEMENTS.map((p) => [p, Object.fromEntries(SIN_IDS.map((s) => [s, 0]))]),
  ) as Counts
  for (const g of guests) for (const p of PLACEMENTS) counts[p][g.p[p]]++
  return counts
}

/** Sins with the highest count in each placement (several on a tie, none when empty). */
export function dominantSins(counts: Counts): Record<Placement, SinId[]> {
  return Object.fromEntries(
    PLACEMENTS.map((p) => {
      const max = Math.max(...SIN_IDS.map((s) => counts[p][s]))
      return [p, max > 0 ? SIN_IDS.filter((s) => counts[p][s] === max) : []]
    }),
  ) as Record<Placement, SinId[]>
}

export type PairScore = (a: Placements, b: Placements) => number
const defaultScore: PairScore = (a, b) => compatibility(a, b).score

/** Generic lines for pairs the compat content has no note for. */
const FALLBACK: Record<Placement, { same: string; diff: string }> = {
  sun: {
    same: 'Same habits, same chaos. You’ll want the exact same things from tonight.',
    diff: 'Your day-to-day styles slot together without anyone keeping score.',
  },
  moon: {
    same: 'Deep down you want the same thing, and you’ll both clock it fast.',
    diff: 'Your inner selves get each other without needing a translator.',
  },
  rising: {
    same: 'Same vibe from across the room. People will assume you came together.',
    diff: 'Instant chemistry: your first impressions click.',
  },
}

/** Notes are keyed by the pair sorted in SIN_IDS order. */
function noteKey(a: SinId, b: SinId): PairKey {
  return (SIN_IDS.indexOf(a) <= SIN_IDS.indexOf(b) ? `${a}:${b}` : `${b}:${a}`) as PairKey
}

/** Why two people click: the placement that carries the match, plus any sins they share. */
export interface MatchReason {
  placement: Placement
  a: SinId
  b: SinId
  note: string
  /** Placements (other than `placement`) where both have the same sin. */
  shared: Placement[]
}

/**
 * The strongest placement for this pair. Among placements within 0.05 of the best part score
 * (ties broken by weight), prefer one the compat content has a written note for.
 */
export function matchReason(a: Placements, b: Placements): MatchReason {
  const { parts } = compatibility(a, b)
  const ranked = [...PLACEMENTS].sort((x, y) => parts[y] - parts[x] || COMPAT.weights[y] - COMPAT.weights[x])
  const near = ranked.filter((p) => parts[p] >= parts[ranked[0]] - 0.05)
  const noted = (p: Placement) => COMPAT.matrices[p].notes[noteKey(a[p], b[p])]
  const placement = near.find((p) => noted(p)) ?? ranked[0]
  const same = a[placement] === b[placement]
  return {
    placement,
    a: a[placement],
    b: b[placement],
    note: noted(placement) ?? FALLBACK[placement][same ? 'same' : 'diff'],
    shared: PLACEMENTS.filter((p) => p !== placement && a[p] === b[p]),
  }
}

export interface Match {
  guest: Guest
  score: number
  reason: MatchReason
}

/**
 * Someone's best matches in the room, highest score first; ties keep arrival order.
 * Skips anyone with the same name, so a guest who posted twice never matches themselves.
 */
export function topMatches(who: Guest, guests: Guest[], k = 3, score: PairScore = defaultScore): Match[] {
  const me = who.name.toLowerCase()
  return guests
    .filter((g) => g.id !== who.id && g.name.toLowerCase() !== me)
    .map((g) => ({ g, s: score(who.p, g.p) }))
    .sort((x, y) => y.s - x.s)
    .slice(0, k)
    .map(({ g, s }) => ({ guest: g, score: s, reason: matchReason(who.p, g.p) }))
}

export interface WallStats {
  total: number
  counts: Counts
  dominant: Record<Placement, SinId[]>
}

export function computeStats(guests: Guest[]): WallStats {
  const counts = countPlacements(guests)
  return { total: guests.length, counts, dominant: dominantSins(counts) }
}
