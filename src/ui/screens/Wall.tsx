import { Fragment, type RefObject } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { PARTY, PLACEMENTS, PLACEMENT_META, SINS, SIN_IDS, type Placement, type SinId } from '../../content'
import { titleFor, type Placements } from '../../engine'
import { href } from '../../router'
import { subscribeResults, type Feed } from '../../wall/client'
import { QrCode } from '../../wall/QrCode'
import { computeStats, topMatches, type Guest, type Match, type WallStats } from '../../wall/stats'
import { normalizeParty, quizUrl } from '../../wall/validate'
import '../../wall/wall.css'

const FRESH_MS = 9000
/** Unpinned, the matchmaker spotlights a new guest this often. */
const ROTATE_MS = 12000
/** A tapped guest stays pinned this long before rotation resumes. */
const PIN_MS = 60000

export function Wall({ party }: { party: string }) {
  const p = normalizeParty(party)
  const [feed, setFeed] = useState<Feed>({ status: 'connecting', guests: [] })
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set())
  const seen = useRef<Set<string> | null>(null)
  // Matchmaker: `spot` rotates on its own; `pinned` is whoever was tapped last.
  const [spot, setSpot] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)
  const matchesRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const prev = document.title
    document.title = `${PARTY.title} · party wall`
    return () => { document.title = prev }
  }, [])

  useEffect(() => {
    seen.current = null
    setFresh(new Set())
    const timers: ReturnType<typeof setTimeout>[] = []
    const stop = subscribeResults(p ?? party, (f) => {
      setFeed(f)
      // Guests present at first live load appear quietly; later arrivals get the entrance.
      if (seen.current === null) {
        if (f.status === 'live') seen.current = new Set(f.guests.map((g) => g.id))
        return
      }
      const arrivals = f.guests.filter((g) => !seen.current!.has(g.id)).map((g) => g.id)
      if (!arrivals.length) return
      arrivals.forEach((id) => seen.current!.add(id))
      setFresh((s) => new Set([...s, ...arrivals]))
      setSpot(arrivals[arrivals.length - 1]) // say hi to the newest arrival
      timers.push(setTimeout(() => setFresh((s) => new Set([...s].filter((id) => !arrivals.includes(id)))), FRESH_MS))
    })
    return () => { stop(); timers.forEach(clearTimeout) }
  }, [p, party])

  const stats = useMemo(() => computeStats(feed.guests), [feed.guests])
  const url = useMemo(() => quizUrl(), [])
  const newestFirst = useMemo(() => [...feed.guests].reverse(), [feed.guests])

  // Rotate the spotlight newest → oldest, then wrap.
  useEffect(() => {
    if (pinned || newestFirst.length < 2) return
    const t = setInterval(() => setSpot((cur) => {
      const i = newestFirst.findIndex((g) => g.id === cur)
      return newestFirst[(i + 1) % newestFirst.length].id
    }), ROTATE_MS)
    return () => clearInterval(t)
  }, [pinned, newestFirst])

  useEffect(() => {
    if (!pinned) return
    const t = setTimeout(() => setPinned(null), PIN_MS)
    return () => clearTimeout(t)
  }, [pinned])

  const selected = newestFirst.find((g) => g.id === (pinned ?? spot)) ?? newestFirst[0] ?? null
  const matches = useMemo(() => (selected ? topMatches(selected, feed.guests) : []), [selected, feed.guests])

  const choose = (id: string, scroll: boolean) => {
    setSpot(id)
    setPinned((cur) => (cur === id && scroll ? null : id))
    // Stacked layout: the panel sits below the grid, so bring it into view.
    if (scroll && window.matchMedia('(max-width: 899px), (orientation: portrait)').matches) {
      const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      matchesRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    }
  }

  if (!p) {
    return (
      <main class="wall wall--message">
        <h1>That party doesn’t exist</h1>
        <p>Party ids use lowercase letters, numbers and dashes. Try <a href={href.wall()}>the main wall</a>.</p>
      </main>
    )
  }

  const n = feed.guests.length
  const density = n <= 12 ? 'l' : n <= 30 ? 'm' : 's'

  return (
    <main class="wall">
      <header class="wall-head">
        <div class="wall-brand">
          <p class="wall-kicker">{PARTY.guestOfHonour}’s birthday <span aria-hidden="true">✦</span> Sun · Moon · Rising</p>
          <h1 class="wall-title">{PARTY.title}</h1>
          <StatusLine feed={feed} />
        </div>
        <div class="wall-count" aria-live="polite">
          <span class="wall-count-num">{n}</span>
          <span class="wall-count-label">{n === 1 ? 'sinner' : 'sinners'} so far</span>
        </div>
        <figure class="wall-qr">
          <QrCode value={url} class="wall-qr-code" label="QR code: scan to take the quiz" />
          <figcaption>Scan to find<br />your sins</figcaption>
        </figure>
      </header>

      <section class="wall-guests" data-density={density} aria-label="Guests">
        {n === 0 ? (
          <div class="wall-empty">
            <p class="wall-empty-star" aria-hidden="true">✦</p>
            <p class="wall-empty-text">Waiting for the first sinner…</p>
            <p class="wall-empty-sub">Scan the code, take the quiz, add yourself to the wall.</p>
          </div>
        ) : (
          <ol class="wall-grid">
            {newestFirst.map((g) => (
              <GuestCard key={g.id} guest={g} fresh={fresh.has(g.id)} selected={g.id === selected?.id} pinned={g.id === pinned} onPick={() => choose(g.id, true)} />
            ))}
          </ol>
        )}
      </section>

      <aside class="wall-stats" aria-label="Party stats">
        <h2 class="wall-stats-title">The room’s chart</h2>
        {PLACEMENTS.map((pl) => <Distribution key={pl} placement={pl} stats={stats} />)}
        <Matchmaker panelRef={matchesRef} who={selected} matches={matches} total={stats.total} pinned={!!pinned} onPick={(id) => choose(id, false)} />
      </aside>
    </main>
  )
}

function StatusLine({ feed }: { feed: Feed }) {
  const text: Record<Feed['status'], string> = {
    connecting: 'Connecting…',
    live: 'Live',
    offline: 'Reconnecting…',
    error: feed.message ?? 'Connection problem',
    'invalid-party': feed.message ?? 'Invalid party',
  }
  return <p class="wall-status" data-status={feed.status} role="status">{text[feed.status]}</p>
}

function SinChips({ p }: { p: Placements }) {
  return (
    <span class="wall-chips">
      {PLACEMENTS.map((pl) => {
        const sin = SINS[p[pl]]
        return (
          <span key={pl} class="wall-chip" style={{ '--sin': sin.accent }} title={`${PLACEMENT_META[pl].name}: ${sin.name}`}>
            <span aria-hidden="true">{sin.emoji}</span>
            <span class="wall-sr">{PLACEMENT_META[pl].name} {sin.name}</span>
          </span>
        )
      })}
    </span>
  )
}

function GuestCard({ guest, fresh, selected, pinned, onPick }: { guest: Guest; fresh: boolean; selected: boolean; pinned: boolean; onPick: () => void }) {
  const cls = ['wall-card', fresh && 'is-fresh', selected && 'is-selected'].filter(Boolean).join(' ')
  return (
    <li class={cls} style={{ '--sin': SINS[guest.p.sun].accent }}>
      <button type="button" class="wall-card-btn" aria-pressed={pinned} onClick={onPick}>
        <span class="wall-card-top">
          <span class="wall-card-name">{guest.name}</span>
          <SinChips p={guest.p} />
        </span>
        <span class="wall-card-title">{titleFor(guest.p)}</span>
      </button>
    </li>
  )
}

function sinList(ids: SinId[]): string {
  return ids.map((s) => `${SINS[s].emoji} ${SINS[s].name}`).join(' & ')
}

function Distribution({ placement, stats }: { placement: Placement; stats: WallStats }) {
  const counts = stats.counts[placement]
  const max = Math.max(1, ...SIN_IDS.map((s) => counts[s]))
  const meta = PLACEMENT_META[placement]
  const dom = stats.dominant[placement]
  return (
    <section class="wall-dist">
      <h3 class="wall-dist-head">
        <span class="wall-dist-name"><span aria-hidden="true">{meta.emoji}</span> {meta.name}</span>
        <span class="wall-dist-dom">
          {dom.length === 0 ? meta.tagline.toLowerCase()
            : dom.length > 3 ? <>a {dom.length}-way tie</>
            : <>mostly <strong>{sinList(dom)}</strong></>}
        </span>
      </h3>
      <ol class="wall-bars">
        {SIN_IDS.map((s) => (
          <li key={s} class="wall-bar" style={{ '--sin': SINS[s].accent, '--h': counts[s] / max }} title={`${SINS[s].name}: ${counts[s]}`}>
            <span class="wall-bar-n">{counts[s] || ''}</span>
            <span class="wall-bar-col" />
            <span class="wall-bar-emoji" aria-hidden="true">{SINS[s].emoji}</span>
            <span class="wall-sr">{SINS[s].name}: {counts[s]}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function sinTag(s: SinId) {
  return <span class="wall-mm-sin" style={{ color: SINS[s].accent }}><span aria-hidden="true">{SINS[s].emoji}</span> {SINS[s].name}</span>
}

function MatchWhy({ m }: { m: Match }) {
  const { placement, a, b, note, shared } = m.reason
  const meta = PLACEMENT_META[placement]
  return (
    <>
      <p class="wall-mm-link">
        <span aria-hidden="true">{meta.emoji}</span> {meta.name}:{' '}
        {a === b ? <>both {sinTag(a)}</> : <>{sinTag(a)} <span class="wall-amp">+</span> {sinTag(b)}</>}
        {shared.length > 0 && (
          <span class="wall-mm-also">
            {' '}· also both {shared.map((p, i) => <Fragment key={p}>{i > 0 && ' & '}{sinTag(m.guest.p[p])} {PLACEMENT_META[p].name}</Fragment>)}
          </span>
        )}
      </p>
      <p class="wall-mm-note">{note}</p>
    </>
  )
}

interface MatchmakerProps {
  who: Guest | null
  matches: Match[]
  total: number
  pinned: boolean
  onPick: (id: string) => void
  panelRef: RefObject<HTMLElement | null>
}

function Matchmaker({ who, matches, total, pinned, onPick, panelRef }: MatchmakerProps) {
  return (
    <section class="wall-mm" ref={panelRef} aria-label="Top matches" aria-live="polite">
      {!who || total < 2 ? (
        <p class="wall-hl-wait">{total ? 'One more guest unlocks the matchmaking.' : 'Stats fill in as guests arrive.'}</p>
      ) : (
        <>
          <p class="wall-mm-kicker">{pinned ? 'Matchmaker' : 'Matchmaker · tap any name'}</p>
          <h3 class="wall-mm-head">
            <span class="wall-mm-who">{who.name}’s</span> top {matches.length === 1 ? 'match' : `${matches.length}`}
          </h3>
          <ol class="wall-mm-list" key={who.id}>
            {matches.map((m, i) => (
              <li key={m.guest.id} class="wall-mm-item" style={{ '--i': i }}>
                <div class="wall-mm-row">
                  <span class="wall-mm-rank">{i + 1}</span>
                  <button type="button" class="wall-mm-name" onClick={() => onPick(m.guest.id)}>{m.guest.name}</button>
                  <SinChips p={m.guest.p} />
                  <span class="wall-hl-pct">{Math.round(m.score * 100)}%</span>
                </div>
                <MatchWhy m={m} />
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
