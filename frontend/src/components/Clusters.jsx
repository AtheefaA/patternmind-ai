import { useMemo, useState } from 'react'
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { COLORS, downloadCsv } from '../utils/helpers'
import '../styles/clusters.css'

const colorOf = (k) => {
  const n = Number(k) || 0
  return COLORS[((n % COLORS.length) + COLORS.length) % COLORS.length]
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const mean = (list) => list.reduce((s, v) => s + v, 0) / list.length
const fmt = (n) => Number(n).toFixed(2)

// Centre, spread and outliers for every cluster
function analyse(points) {
  const groups = new Map()
  points.forEach((p, id) => {
    if (!groups.has(p.cluster)) groups.set(p.cluster, [])
    groups.get(p.cluster).push({ ...p, id })
  })

  return [...groups]
    .sort(([a], [b]) => (a > b ? 1 : -1))
    .map(([key, members]) => {
      const centre = { x: mean(members.map((p) => p.x)), y: mean(members.map((p) => p.y)) }
      const gaps = members.map((p) => distance(p, centre))
      const spread = mean(gaps)
      const sd = Math.sqrt(mean(gaps.map((g) => (g - spread) ** 2)))
      return {
        key,
        centre,
        spread,
        color: colorOf(key),
        points: members.map((p, n) => ({
          ...p,
          gap: gaps[n],
          outlier: sd > 0 && gaps[n] > spread + 2 * sd,
        })),
      }
    })
}

// Square-ish window around a set of points, with some padding
function boundsOf(points) {
  const axis = (key) => {
    const values = points.map((p) => p[key])
    const min = Math.min(...values)
    const max = Math.max(...values)
    const pad = (max - min) * 0.08 || 1
    return [min - pad, max + pad]
  }
  return { x: axis('x'), y: axis('y') }
}

const scaleRange = ([min, max], factor) => {
  const mid = (min + max) / 2
  const half = ((max - min) / 2) * factor
  return [mid - half, mid + half]
}

function Dot({ cx, cy, payload, color, dimmed, selected, near, showOutliers }) {
  if (cx == null || cy == null) return null
  const classes = ['cl-dot', dimmed && 'is-dimmed', selected && 'is-selected', near && 'is-near']
    .filter(Boolean)
    .join(' ')

  return (
    <g className={classes} style={{ '--delay': `${(payload.id % 40) * 15}ms`, color }}>
      {showOutliers && payload.outlier && <circle className="cl-pulse" cx={cx} cy={cy} r="9" />}
      <circle className="cl-core" cx={cx} cy={cy} r={selected ? 8 : 5} />
    </g>
  )
}

function Centre({ cx, cy, color }) {
  if (cx == null || cy == null) return null
  return (
    <g className="cl-centre" style={{ color }} transform={`translate(${cx} ${cy})`}>
      <circle r="12" />
      <path d="M-6 0H6M0-6V6" />
    </g>
  )
}

function Tip({ active, payload }) {
  const p = active && payload?.[0]?.payload
  if (!p || p.isCentre) return null
  return (
    <div className="cl-tip">
      <strong style={{ color: colorOf(p.cluster) }}>
        {p.outlier ? 'Outlier in' : 'Point in'} cluster {p.cluster}
      </strong>
      <span>Component 1: {fmt(p.x)}</span>
      <span>Component 2: {fmt(p.y)}</span>
      <span>From centre: {fmt(p.gap)}</span>
    </div>
  )
}

export default function Clusters({ data }) {
  const [hidden, setHidden] = useState([])
  const [hovered, setHovered] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [showCentres, setShowCentres] = useState(true)
  const [showOutliers, setShowOutliers] = useState(true)
  const [view, setView] = useState(null)
  const [replay, setReplay] = useState(0)

  const clusters = useMemo(() => analyse(data.points), [data.points])
  const all = useMemo(() => clusters.flatMap((c) => c.points), [clusters])

  if (!all.length) return <p className="cl cl-empty">No points to cluster yet.</p>

  const shown = clusters.filter((c) => !hidden.includes(c.key))
  const bounds = view || boundsOf(all)
  const inView = (p) =>
    p.x >= bounds.x[0] && p.x <= bounds.x[1] && p.y >= bounds.y[0] && p.y <= bounds.y[1]

  const selected = all.find((p) => p.id === selectedId && !hidden.includes(p.cluster))
  const neighbours = selected
    ? shown
        .flatMap((c) => c.points)
        .filter((p) => p.id !== selected.id)
        .map((p) => ({ ...p, away: distance(p, selected) }))
        .sort((a, b) => a.away - b.away)
        .slice(0, 5)
    : []
  const nearIds = new Set(neighbours.map((p) => p.id))
  const outliers = shown.flatMap((c) => c.points).filter((p) => p.outlier).length

  const toggle = (key) =>
    setHidden((h) => (h.includes(key) ? h.filter((k) => k !== key) : [...h, key]))

  const zoom = (factor) =>
    setView({ x: scaleRange(bounds.x, factor), y: scaleRange(bounds.y, factor) })

  const reset = () => {
    setView(null)
    setHidden([])
    setSelectedId(null)
    setReplay((r) => r + 1)
  }

  const exportCsv = () =>
    downloadCsv(
      'clusters.csv',
      shown
        .flatMap((c) => c.points)
        .map(({ id, gap, outlier, ...p }) => ({ ...p, distanceFromCentre: fmt(gap), outlier })),
    )

  return (
    <section className="cl">
      <header className="cl-header">
        <div>
          <h2>Cluster explorer</h2>
          <p>
            {all.length} points · {clusters.length} clusters · {outliers} {outliers === 1 ? 'outlier' : 'outliers'}
          </p>
        </div>
        <button className="cl-btn cl-primary" onClick={exportCsv} disabled={!shown.length}>
          ↓ Download CSV
        </button>
      </header>

      <div className="cl-cards">
        {clusters.map((c) => (
          <article
            key={c.key}
            className={`cl-card${hidden.includes(c.key) ? ' is-off' : ''}`}
            style={{ '--tone': c.color }}
            onMouseEnter={() => setHovered(c.key)}
            onMouseLeave={() => setHovered(null)}
          >
            <h3>Cluster {c.key}</h3>
            <b>{c.points.length}</b>
            <span>
              {Math.round((c.points.length / all.length) * 100)}% · spread {fmt(c.spread)}
            </span>
            <div>
              <button aria-pressed={!hidden.includes(c.key)} onClick={() => toggle(c.key)}>
                {hidden.includes(c.key) ? 'Show' : 'Hide'}
              </button>
              <button
                onClick={() => {
                  setHidden((h) => h.filter((k) => k !== c.key))
                  setView(boundsOf(c.points))
                }}
              >
                Focus
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="cl-toolbar">
        <button className="cl-btn" onClick={() => zoom(0.7)} aria-label="Zoom in">＋</button>
        <button className="cl-btn" onClick={() => zoom(1.4)} aria-label="Zoom out">－</button>
        <button className="cl-btn" aria-pressed={showCentres} onClick={() => setShowCentres((s) => !s)}>
          ⊕ Centres
        </button>
        <button className="cl-btn" aria-pressed={showOutliers} onClick={() => setShowOutliers((s) => !s)}>
          ◎ Outliers
        </button>
        <button className="cl-btn" onClick={reset}>↻ Reset</button>
      </div>

      <div className="cl-stage">
        <ResponsiveContainer width="100%" height={420}>
          <ScatterChart key={replay} margin={{ top: 16, right: 20, bottom: 28, left: 8 }}>
            <CartesianGrid className="cl-grid" strokeDasharray="3 6" />
            <XAxis
              type="number"
              dataKey="x"
              name="Component 1"
              domain={bounds.x}
              allowDataOverflow
              tickFormatter={(v) => Number(v.toFixed(1))}
              label={{ value: 'Component 1', position: 'bottom' }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="Component 2"
              domain={bounds.y}
              allowDataOverflow
              tickFormatter={(v) => Number(v.toFixed(1))}
              label={{ value: 'Component 2', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<Tip />} cursor={{ strokeDasharray: '4 4' }} />
            {shown.map((c) => (
              <Scatter
                key={c.key}
                data={c.points.filter(inView)}
                fill={c.color}
                isAnimationActive={false}
                onClick={(p) => setSelectedId((p.payload || p).id)}
                shape={(props) => (
                  <Dot
                    {...props}
                    color={c.color}
                    showOutliers={showOutliers}
                    selected={props.payload.id === selected?.id}
                    near={nearIds.has(props.payload.id)}
                    dimmed={
                      (hovered !== null && hovered !== c.key) ||
                      (selected && props.payload.id !== selected.id && !nearIds.has(props.payload.id))
                    }
                  />
                )}
              />
            ))}
            {showCentres &&
              shown.map((c) => (
                <Scatter
                  key={`centre-${c.key}`}
                  data={[{ ...c.centre, cluster: c.key, isCentre: true }].filter(inView)}
                  isAnimationActive={false}
                  shape={(props) => <Centre {...props} color={c.color} />}
                />
              ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {selected ? (
        <aside className="cl-inspector" key={selected.id}>
          <div>
            <h4 style={{ color: colorOf(selected.cluster) }}>Selected point · cluster {selected.cluster}</h4>
            <p>
              ({fmt(selected.x)}, {fmt(selected.y)}), {fmt(selected.gap)} from its centre
              {selected.outlier && ', flagged as an outlier'}
            </p>
          </div>
          <ul>
            {neighbours.map((p) => (
              <li key={p.id}>
                <button onClick={() => setSelectedId(p.id)}>
                  <i style={{ background: colorOf(p.cluster) }} />
                  Cluster {p.cluster} · {fmt(p.away)} away
                </button>
              </li>
            ))}
          </ul>
          <button className="cl-btn" onClick={() => setSelectedId(null)}>Close</button>
        </aside>
      ) : (
        <p className="cl-hint">Click a point to see its nearest neighbours.</p>
      )}
    </section>
  )
}