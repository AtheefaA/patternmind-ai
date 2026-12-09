import { useEffect, useMemo, useRef, useState } from 'react'
import { COLORS, downloadCsv } from '../utils/helpers'
import '../styles/Network.css'

const W = 520, H = 410, CX = 260, CY = 205, R_OUT = 158, R_IN = 76

const strength = (a) => (a >= 0.7 ? 'strong' : a >= 0.5 ? 'moderate' : 'weak')
const short = (s, n = 10) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s))
const sign = (v) => `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`

const edgeGeom = (a, b) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const px = mx + (CX - mx) * 0.3, py = my + (CY - my) * 0.3
  return {
    d: `M${a[0]},${a[1]}Q${px},${py} ${b[0]},${b[1]}`,
    mid: [(a[0] + 2 * px + b[0]) / 4, (a[1] + 2 * py + b[1]) / 4],
  }
}

/* smoothly glides node positions whenever the target layout changes */
function useTween(target, ms = 700) {
  const [cur, setCur] = useState(() => target.map(() => [CX, CY]))
  const from = useRef(cur)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = target
      setCur(target)
      return
    }
    const start = from.current
    let raf, t0
    const tick = (t) => {
      t0 ??= t
      const p = Math.min((t - t0) / ms, 1)
      const e = 1 - Math.pow(1 - p, 3)
      const next = target.map((pt, i) => {
        const s = start[i] || [CX, CY]
        return [s[0] + (pt[0] - s[0]) * e, s[1] + (pt[1] - s[1]) * e]
      })
      from.current = next
      setCur(next)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return cur
}

function Item({ label, v, onClick, active, i }) {
  const a = Math.abs(v)
  return (
    <li style={{ '--i': i }}>
      <button className={`nw-item${active ? ' sel' : ''}`} onClick={onClick} aria-pressed={active}>
        <span className="nw-names">{label}</span>
        <span className={`nw-bar ${v > 0 ? 'pos' : 'neg'}`} style={{ '--v': a }} aria-hidden="true"><i /></span>
        <span className={`nw-val ${v > 0 ? 'pos' : 'neg'}`}>{sign(v)} · {strength(a)}</span>
      </button>
    </li>
  )
}

export default function Network({ data: { columns, correlation } }) {
  const n = columns.length
  const [min, setMin] = useState(0.3)
  const [dir, setDir] = useState('all')
  const [layout, setLayout] = useState('circle')
  const [labels, setLabels] = useState(true)
  const [motion, setMotion] = useState(true)
  const [sel, setSel] = useState(null)
  const [pair, setPair] = useState(null)
  const [hoverNode, setHoverNode] = useState(null)
  const [hoverEdge, setHoverEdge] = useState(null)

  const allLinks = useMemo(() => {
    const out = []
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const v = correlation[i]?.[j]
        if (Number.isFinite(v)) out.push({ i, j, v, key: `${i}-${j}` })
      }
    return out
  }, [n, correlation])

  const passing = useMemo(() => allLinks.filter((l) => Math.abs(l.v) >= min), [allLinks, min])
  const counts = useMemo(
    () => ({ pos: passing.filter((l) => l.v > 0).length, neg: passing.filter((l) => l.v < 0).length }),
    [passing]
  )
  const links = useMemo(
    () => passing.filter((l) => dir === 'all' || (dir === 'pos' ? l.v > 0 : l.v < 0)),
    [passing, dir]
  )
  const ranked = useMemo(() => [...links].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), [links])

  const { deg, cnt } = useMemo(() => {
    const deg = Array(n).fill(0), cnt = Array(n).fill(0)
    links.forEach(({ i, j, v }) => {
      deg[i] += Math.abs(v); deg[j] += Math.abs(v)
      cnt[i]++; cnt[j]++
    })
    return { deg, cnt }
  }, [links, n])
  const maxDeg = Math.max(...deg, 0)

  const target = useMemo(() => {
    if (layout === 'circle')
      return columns.map((_, i) => {
        const a = (2 * Math.PI * i) / n - Math.PI / 2
        return [CX + R_OUT * Math.cos(a), CY + R_OUT * Math.sin(a)]
      })
    const order = [...columns.keys()].sort((a, b) => deg[b] - deg[a])
    const inner = Math.max(1, Math.ceil(n / 3))
    const outer = Math.max(1, n - inner)
    const pos = Array(n)
    order.forEach((idx, r) => {
      const isInner = r < inner
      const k = isInner ? r : r - inner
      const m = isInner ? inner : outer
      const a = (2 * Math.PI * k) / m - Math.PI / 2 + (isInner ? 0 : Math.PI / m)
      const rad = isInner ? (inner === 1 ? 0 : R_IN) : R_OUT
      pos[idx] = [CX + rad * Math.cos(a), CY + rad * Math.sin(a)]
    })
    return pos
  }, [columns, n, layout, deg])

  const pos = useTween(target)

  const active = hoverNode ?? sel
  const focus = useMemo(() => {
    const edgeKey = hoverEdge ?? (active === null ? pair : null)
    if (edgeKey) {
      const l = links.find((x) => x.key === edgeKey)
      return l ? { nodes: new Set([l.i, l.j]), edges: new Set([edgeKey]) } : null
    }
    if (active !== null) {
      const nodes = new Set([active]), edges = new Set()
      links.forEach((l) => {
        if (l.i === active || l.j === active) { nodes.add(l.i); nodes.add(l.j); edges.add(l.key) }
      })
      return { nodes, edges }
    }
    return null
  }, [hoverEdge, pair, active, links])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { setSel(null); setPair(null) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const toggleNode = (i) => { setPair(null); setSel((s) => (s === i ? null : i)) }
  const togglePair = (key) => { setSel(null); setPair((p) => (p === key ? null : key)) }
  const reset = () => { setMin(0.3); setDir('all'); setLayout('circle'); setSel(null); setPair(null) }

  const exportCsv = () =>
    downloadCsv(
      'network-links.csv',
      ranked.map((l) => ({
        variable_a: columns[l.i],
        variable_b: columns[l.j],
        correlation: +l.v.toFixed(4),
        direction: l.v > 0 ? 'positive' : 'negative',
        strength: strength(Math.abs(l.v)),
      }))
    )

  const top = ranked[0]
  const hub = links.length ? deg.indexOf(maxDeg) : -1
  const rOf = (i) => 13 + (maxDeg ? 13 * (deg[i] / maxDeg) : 0)

  const detail = useMemo(
    () =>
      sel === null
        ? []
        : links
            .filter((l) => l.i === sel || l.j === sel)
            .map((l) => ({ key: l.key, other: l.i === sel ? l.j : l.i, v: l.v }))
            .sort((a, b) => Math.abs(b.v) - Math.abs(a.v)),
    [links, sel]
  )

  const tipLink = hoverEdge ? links.find((l) => l.key === hoverEdge) : null
  let tip = null
  if (tipLink) {
    const g = edgeGeom(pos[tipLink.i], pos[tipLink.j])
    const text = `${short(columns[tipLink.i], 14)} ↔ ${short(columns[tipLink.j], 14)}   r = ${sign(tipLink.v)}`
    const w = text.length * 6.1 + 18
    tip = { x: Math.min(Math.max(g.mid[0] - w / 2, 6), W - w - 6), y: g.mid[1] - 34, w, text }
  }

  return (
    <section
      className={`nw${motion ? '' : ' still'}`}
      style={{ '--pos': COLORS[0], '--neg': COLORS[1] }}
      aria-label="Variable relationship network"
    >
      <p className="nw-note">
        Lines join variables with an absolute correlation of {min.toFixed(2)} or more. Correlation does not show cause.
      </p>

      <p className="nw-summary">
        <span style={{ '--d': '0ms' }}><em aria-hidden="true">🧬</em><b>{n}</b>variables</span>
        <span style={{ '--d': '80ms' }}><em aria-hidden="true">🔗</em><b key={links.length} className="nw-bump">{links.length}</b>links shown</span>
        <span style={{ '--d': '160ms' }}>
          <em aria-hidden="true">🏆</em>
          <b>{top ? `${short(columns[top.i], 7)} ↔ ${short(columns[top.j], 7)}` : '—'}</b>
          {top ? `strongest pair (r = ${sign(top.v)})` : 'strongest pair'}
        </span>
        <span style={{ '--d': '240ms' }}><em aria-hidden="true">🌐</em><b>{hub >= 0 ? short(columns[hub], 12) : '—'}</b>most connected</span>
      </p>

      <div className="nw-rel">
        <div className="nw-web">
          <svg viewBox={`0 0 ${W} ${H}`} className="network" role="group" aria-label="Variable relationship network graph">
            <circle className="nw-guide" cx={CX} cy={CY} r={R_OUT} />
            <circle className={`nw-guide inner${layout === 'hubs' ? ' show' : ''}`} cx={CX} cy={CY} r={R_IN} />

            {links.map((l, idx) => {
              const g = edgeGeom(pos[l.i], pos[l.j])
              const on = focus?.edges.has(l.key)
              const dim = focus && !on
              const a = Math.abs(l.v)
              return (
                <g key={l.key} className={`nw-link ${l.v > 0 ? 'pos' : 'neg'}${on ? ' on' : ''}${dim ? ' dim' : ''}`}>
                  <path className="nw-edge" d={g.d} pathLength="1" style={{ '--i': Math.min(idx, 40), '--w': 1 + a * 6, '--o': 0.28 + a * 0.6 }} />
                  <path
                    className="nw-hit"
                    d={g.d}
                    onMouseEnter={() => setHoverEdge(l.key)}
                    onMouseLeave={() => setHoverEdge(null)}
                    onClick={() => togglePair(l.key)}
                  />
                </g>
              )
            })}

            {columns.map((c, i) => {
              const r = rOf(i)
              const t = maxDeg ? deg[i] / maxDeg : 0
              const dim = focus && !focus.nodes.has(i)
              return (
                <g
                  key={c}
                  className={`nw-node${sel === i ? ' sel' : ''}${dim ? ' dim' : ''}`}
                  style={{ transform: `translate(${pos[i][0]}px, ${pos[i][1]}px)` }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={sel === i}
                  aria-label={`${c}: ${cnt[i]} ${cnt[i] === 1 ? 'link' : 'links'}`}
                  onClick={() => toggleNode(i)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleNode(i) } }}
                  onMouseEnter={() => setHoverNode(i)}
                  onMouseLeave={() => setHoverNode(null)}
                  onFocus={() => setHoverNode(i)}
                  onBlur={() => setHoverNode(null)}
                >
                  <title>{c}</title>
                  <g className="nw-pop" style={{ '--i': i }}>
                    <g className="nw-float" style={{ '--fd': `${(i % 6) * -0.8}s` }}>
                      {sel === i && <circle className="nw-halo" r={r + 6} />}
                      <circle className="nw-dot" r={r} style={{ fill: `hsl(${235 + 95 * t} 78% ${62 - 8 * t}%)` }} />
                      {labels && <text className="nw-label" y={r + 14}>{short(c)}</text>}
                    </g>
                  </g>
                </g>
              )
            })}

            {!links.length && (
              <text className="nw-empty" x={CX} y={CY}>
                No links at this setting. Lower the threshold.
              </text>
            )}

            {tip && (
              <g className="nw-tip" transform={`translate(${tip.x} ${tip.y})`} pointerEvents="none">
                <rect width={tip.w} height="24" rx="12" />
                <text x={tip.w / 2} y="16">{tip.text}</text>
              </g>
            )}
          </svg>

          <p className="nw-legend">
            <span><i className="pos" />positive</span>
            <span><i className="neg" />negative</span>
            <span>thicker = stronger · bigger node = more links</span>
          </p>
          {(sel !== null || pair) && (
            <button className="nw-clear" onClick={() => { setSel(null); setPair(null) }}>Clear selection (Esc)</button>
          )}
        </div>

        <div className="nw-side">
          <label className="nw-slider">
            <span>Minimum correlation strength: <b>{min.toFixed(2)}</b></span>
            <input type="range" min="0.1" max="0.9" step="0.05" value={min} onChange={(e) => setMin(+e.target.value)} />
          </label>

          <div className="nw-chips" role="group" aria-label="Link direction">
            <button aria-pressed={dir === 'all'} onClick={() => setDir('all')}>All <b>{passing.length}</b></button>
            <button aria-pressed={dir === 'pos'} onClick={() => setDir('pos')}>Positive <b>{counts.pos}</b></button>
            <button aria-pressed={dir === 'neg'} onClick={() => setDir('neg')}>Negative <b>{counts.neg}</b></button>
          </div>

          <div className="nw-chips" role="group" aria-label="Layout">
            <button aria-pressed={layout === 'circle'} onClick={() => setLayout('circle')}>◯ Circle</button>
            <button aria-pressed={layout === 'hubs'} onClick={() => setLayout('hubs')}>◉ Hubs in centre</button>
            <button aria-pressed={labels} onClick={() => setLabels((v) => !v)}>Aa Labels</button>
            <button aria-pressed={motion} onClick={() => setMotion((v) => !v)}>✨ Motion</button>
          </div>

          <h3>{sel !== null ? columns[sel] : 'Strongest relationships'}</h3>
          {sel !== null && (
            <p className="nw-sub">
              {detail.length
                ? `${detail.length} ${detail.length === 1 ? 'link' : 'links'}. Select one to jump to that variable.`
                : 'No links with this variable at the current settings.'}
            </p>
          )}
          {sel === null && !ranked.length && <p className="nw-empty-p">Nothing to rank at this threshold.</p>}
          {sel === null && ranked.length > 0 && <p className="nw-sub">Click a row, a line or a variable to explore it.</p>}

          <ol className="nw-list">
            {sel !== null
              ? detail.map((d, i) => (
                  <Item key={d.key} i={i} v={d.v} label={columns[d.other]} onClick={() => toggleNode(d.other)} />
                ))
              : ranked.slice(0, 12).map((l, i) => (
                  <Item
                    key={l.key}
                    i={i}
                    v={l.v}
                    active={pair === l.key}
                    label={<>{short(columns[l.i], 12)}<i> ↔ </i>{short(columns[l.j], 12)}</>}
                    onClick={() => togglePair(l.key)}
                  />
                ))}
          </ol>

          <div className="nw-tools">
            <button onClick={reset}>↺ Reset</button>
            <button onClick={exportCsv} disabled={!ranked.length}>⬇ Export links (CSV)</button>
          </div>
        </div>
      </div>

      <p className="nw-sr" aria-live="polite">
        {sel !== null ? `${columns[sel]} selected, ${cnt[sel]} links.` : ''}
      </p>
    </section>
  )
}