import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { score, downloadCsv } from '../utils/helpers'
import '../styles/insights.css'

const METRICS = ['significance', 'consistency', 'confidence', 'impact']
const EVEN = Object.fromEntries(METRICS.map((k) => [k, 1]))
const PIN_KEY = 'insights:pins'

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// Works whether score() returns 0–1 or 0–100
const toPct = (n) => Math.max(0, Math.min(100, n <= 1 ? n * 100 : n))
const tierOf = (pct) => (pct >= 75 ? 'strong' : pct >= 50 ? 'moderate' : 'weak')
const weakest = (i) => METRICS.reduce((a, b) => (i[b] < i[a] ? b : a))

function weighted(insight, weights) {
  const total = METRICS.reduce((s, k) => s + weights[k], 0)
  if (!total) return 0
  return Math.round((METRICS.reduce((s, k) => s + insight[k] * weights[k], 0) / total) * 100)
}

function loadPins() {
  try {
    return JSON.parse(localStorage.getItem(PIN_KEY)) || []
  } catch {
    return []
  }
}

function useCountUp(target) {
  const [value, setValue] = useState(0)
  const current = useRef(0)

  useEffect(() => {
    if (reducedMotion()) {
      current.current = target
      setValue(target)
      return
    }
    const from = current.current
    const start = performance.now()
    let frame
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - start) / 800))
      current.current = from + (target - from) * (1 - (1 - p) ** 3)
      setValue(current.current)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return value
}

function ScoreRing({ value }) {
  const shown = useCountUp(value)
  const decimals = Number.isInteger(value) ? 0 : value <= 1 ? 2 : 1

  return (
    <div className="ix-ring">
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle className="ix-ring-track" cx="22" cy="22" r="19" />
        <circle
          className="ix-ring-fill"
          cx="22"
          cy="22"
          r="19"
          pathLength="100"
          strokeDasharray={`${toPct(shown)} 100`}
        />
      </svg>
      <b>{shown.toFixed(decimals)}</b>
    </div>
  )
}

function Radar({ items }) {
  const point = (index, r) => {
    const angle = (Math.PI * 2 * index) / METRICS.length - Math.PI / 2
    return [Math.cos(angle) * r, Math.sin(angle) * r]
  }
  const polygon = (radii) => radii.map((r, n) => point(n, r).join(',')).join(' ')

  return (
    <svg
      className="ix-radar"
      viewBox="-110 -65 220 130"
      role="img"
      aria-label={`Metric shape of ${items.map((i) => i.title).join(' and ')}`}
    >
      {[0.25, 0.5, 0.75, 1].map((s) => (
        <polygon key={s} className="ix-grid" points={polygon(METRICS.map(() => 45 * s))} />
      ))}
      {items.map((item, n) => (
        <polygon
          key={item.title}
          className={`ix-shape ix-shape-${n}`}
          points={polygon(METRICS.map((k) => 45 * item[k]))}
        />
      ))}
      {METRICS.map((k, n) => {
        const [x, y] = point(n, 55)
        return (
          <text key={k} x={x} y={y} textAnchor={Math.abs(x) < 1 ? 'middle' : x > 0 ? 'start' : 'end'}>
            {k}
          </text>
        )
      })}
    </svg>
  )
}

function spotlight(event) {
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--x', `${event.clientX - box.left}px`)
  event.currentTarget.style.setProperty('--y', `${event.clientY - box.top}px`)
}

export default function Insights({ data }) {
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('score')
  const [weights, setWeights] = useState(EVEN)
  const [showWeights, setShowWeights] = useState(false)
  const [pins, setPins] = useState(loadPins)
  const [open, setOpen] = useState(null)
  const [compare, setCompare] = useState([])
  const [copied, setCopied] = useState(null)
  const nodes = useRef(new Map())
  const positions = useRef(new Map())

  const custom = METRICS.some((k) => weights[k] !== 1)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const value = (i) => {
      if (sortBy !== 'score') return i[sortBy]
      return custom ? weighted(i, weights) : score(i)
    }
    return data.insights
      .filter((i) => `${i.title} ${i.why}`.toLowerCase().includes(needle))
      .sort((a, b) => pins.includes(b.title) - pins.includes(a.title) || value(b) - value(a))
  }, [data.insights, query, sortBy, weights, custom, pins])

  const compared = compare.map((t) => data.insights.find((i) => i.title === t)).filter(Boolean)

  useEffect(() => {
    try {
      localStorage.setItem(PIN_KEY, JSON.stringify(pins))
    } catch {
      /* storage blocked: pins last for this session only */
    }
  }, [pins])

  // New cards slide in; existing cards glide to their new rank
  useLayoutEffect(() => {
    const next = new Map()
    let entering = 0
    visible.forEach((i) => {
      const node = nodes.current.get(i.title)
      if (!node) return
      const top = node.offsetTop
      const before = positions.current.get(i.title)
      next.set(i.title, top)
      if (reducedMotion() || !node.animate) return
      if (before === undefined) {
        node.animate(
          [{ opacity: 0, transform: 'translateY(24px) scale(.97)' }, { opacity: 1, transform: 'none' }],
          { duration: 500, delay: entering++ * 80, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' },
        )
      } else if (before !== top) {
        node.animate(
          [{ transform: `translateY(${before - top}px)` }, { transform: 'none' }],
          { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' },
        )
      }
    })
    positions.current = next
  })

  if (!data.insights.length) {
    return (
      <div className="ix ix-empty">
        <p>No pattern passed the checks for this dataset.</p>
      </div>
    )
  }

  const togglePin = (title) =>
    setPins((p) => (p.includes(title) ? p.filter((t) => t !== title) : [...p, title]))

  const toggleCompare = (title) =>
    setCompare((c) => (c.includes(title) ? c.filter((t) => t !== title) : [...c, title].slice(-2)))

  const copy = async (i) => {
    const stats = METRICS.map((k) => `${k} ${Math.round(i[k] * 100)}`).join(', ')
    try {
      await navigator.clipboard.writeText(`${i.title}\n${i.why}\nScore ${score(i)} (${stats})`)
      setCopied(i.title)
      setTimeout(() => setCopied(null), 1500)
    } catch {
      setCopied(null)
    }
  }

  const exportCsv = () =>
    downloadCsv(
      'insights.csv',
      visible.map((i) => ({
        ...i,
        score: score(i),
        ...(custom && { yourScore: weighted(i, weights) }),
      })),
    )

  return (
    <section className="ix">
      <header className="ix-header">
        <div>
          <h2>Insights</h2>
          <p>
            Showing {visible.length} of {data.insights.length} patterns
          </p>
        </div>
        <button className="ix-btn ix-primary" onClick={exportCsv} disabled={!visible.length}>
          ↓ Download CSV
        </button>
      </header>

      <div className="ix-toolbar">
        <input
          type="search"
          placeholder="Search insights…"
          aria-label="Search insights"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="score">Sort: {custom ? 'your score' : 'overall score'}</option>
          {METRICS.map((k) => (
            <option key={k} value={k}>
              Sort: {k}
            </option>
          ))}
        </select>
        <button className="ix-btn" aria-expanded={showWeights} onClick={() => setShowWeights((s) => !s)}>
          ⚖ Priorities
        </button>
      </div>

      {showWeights && (
        <div className="ix-panel ix-weights">
          <p>Slide to say what matters most. The ranking updates live.</p>
          {METRICS.map((k) => (
            <label key={k}>
              <span>{k}</span>
              <input
                type="range"
                min="0"
                max="3"
                step="0.5"
                value={weights[k]}
                onChange={(e) => {
                  setWeights((w) => ({ ...w, [k]: Number(e.target.value) }))
                  setSortBy('score')
                }}
              />
              <output>{weights[k]}×</output>
            </label>
          ))}
          <button className="ix-btn" onClick={() => setWeights(EVEN)} disabled={!custom}>
            Reset
          </button>
        </div>
      )}

      {compared.length > 0 && (
        <div className="ix-panel ix-compare">
          <Radar items={compared} />
          <div>
            <h4>{compared.length < 2 ? 'Pick one more to compare' : 'Head to head'}</h4>
            {compared.map((i, n) => (
              <p key={i.title} className={`ix-legend ix-legend-${n}`}>
                {i.title}
              </p>
            ))}
            <button className="ix-btn" onClick={() => setCompare([])}>
              Clear
            </button>
          </div>
        </div>
      )}

      {!visible.length && <p className="ix-none">No insight matches “{query}”.</p>}

      <ol className="ix-list">
        {visible.map((i, rank) => {
          const shown = custom ? weighted(i, weights) : score(i)
          const tier = tierOf(toPct(shown))
          const pinned = pins.includes(i.title)
          const expanded = open === i.title

          return (
            <li
              key={i.title}
              ref={(node) => (node ? nodes.current.set(i.title, node) : nodes.current.delete(i.title))}
              className={`ix-card ix-${tier}${pinned ? ' ix-pinned' : ''}`}
              onMouseMove={spotlight}
            >
              <ScoreRing value={shown} />
              <div className="ix-body">
                <div className="ix-tags">
                  <span>#{rank + 1}</span>
                  <span className="ix-tier">{tier}</span>
                  {custom && <span>your score</span>}
                  {pinned && <span>pinned</span>}
                </div>
                <h3>{i.title}</h3>
                <p>{i.why}</p>

                <div className="ix-metrics">
                  {METRICS.map((k) => (
                    <div key={k} className="ix-metric">
                      <span>{k}</span>
                      <div
                        className="ix-bar"
                        role="meter"
                        aria-label={k}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(i[k] * 100)}
                      >
                        <i style={{ width: `${i[k] * 100}%` }} />
                      </div>
                      <b>{Math.round(i[k] * 100)}</b>
                    </div>
                  ))}
                </div>

                <div className="ix-actions">
                  <button aria-pressed={pinned} onClick={() => togglePin(i.title)}>
                    {pinned ? '★ Pinned' : '☆ Pin'}
                  </button>
                  <button aria-pressed={compare.includes(i.title)} onClick={() => toggleCompare(i.title)}>
                    ⇄ Compare
                  </button>
                  <button onClick={() => copy(i)}>{copied === i.title ? '✓ Copied' : '⧉ Copy'}</button>
                  <button aria-expanded={expanded} onClick={() => setOpen(expanded ? null : i.title)}>
                    {expanded ? '▴ Less' : '▾ Details'}
                  </button>
                </div>

                {expanded && (
                  <div className="ix-details">
                    <Radar items={[i]} />
                    <p>
                      Weakest area: <strong>{weakest(i)}</strong> at {Math.round(i[weakest(i)] * 100)}. Check
                      this before acting on the insight.
                    </p>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}