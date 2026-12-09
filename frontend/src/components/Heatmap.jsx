import { useMemo, useRef, useState, useCallback } from 'react'
import '../styles/Heatmap.css'

/* ---------- helpers ---------- */

const strengthOf = (v) => {
  const a = Math.abs(v)
  if (a >= 0.8) return 'Very strong'
  if (a >= 0.6) return 'Strong'
  if (a >= 0.4) return 'Moderate'
  if (a >= 0.2) return 'Weak'
  return 'Negligible'
}

const PALETTES = {
  diverging: {
    label: 'Diverging',
    paint: (v) => {
      const a = 0.08 + Math.abs(v) * 0.82
      return v >= 0 ? `rgba(52,70,196,${a})` : `rgba(209,54,122,${a})`
    },
    light: (v) => Math.abs(v) > 0.55,
  },
  spectrum: {
    label: 'Spectrum',
    paint: (v) => {
      const t = (v + 1) / 2
      return `hsl(${Math.round(330 - t * 140)} 78% ${Math.round(52 - Math.abs(v) * 8)}%)`
    },
    light: () => true,
  },
  mono: {
    label: 'Mono',
    paint: (v) => `rgba(14,150,120,${0.06 + Math.abs(v) * 0.88})`,
    light: (v) => Math.abs(v) > 0.6,
  },
}

const legendGradient = (paint) =>
  `linear-gradient(90deg, ${[-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]
    .map((v) => paint(v))
    .join(',')})`

const sameCell = (p, i, j) => p && ((p.i === i && p.j === j) || (p.i === j && p.j === i))

/* ---------- small UI pieces ---------- */

function Segmented({ value, options, onChange, label }) {
  return (
    <div className="hm-seg" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          className={value === key ? 'on' : ''}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

function Switch({ checked, onChange, children }) {
  return (
    <label className="hm-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden="true"><span className="thumb" /></span>
      {children}
    </label>
  )
}

/* ---------- main component ---------- */

export default function Heatmap({ data: { columns = [], correlation = [] } = {}, theme = 'auto' }) {
  const [palette, setPalette] = useState('diverging')
  const [sortMode, setSortMode] = useState('original')
  const [shape, setShape] = useState('full')
  const [threshold, setThreshold] = useState(0)
  const [showValues, setShowValues] = useState(true)
  const [scan, setScan] = useState(true)
  const [query, setQuery] = useState('')
  const [hover, setHover] = useState(null)
  const [pinned, setPinned] = useState(null)
  const [animKey, setAnimKey] = useState(0)

  const tipRef = useRef(null)
  const gridRef = useRef(null)
  const pal = PALETTES[palette]

  /* column order: original or by overall correlation strength, then filtered by search */
  const order = useMemo(() => {
    let idx = columns.map((_, i) => i)
    if (sortMode === 'strength') {
      const score = (i) =>
        (correlation[i] || []).reduce((s, v, j) => s + (j === i ? 0 : Math.abs(v)), 0)
      idx = [...idx].sort((a, b) => score(b) - score(a))
    }
    const q = query.trim().toLowerCase()
    return q ? idx.filter((i) => String(columns[i]).toLowerCase().includes(q)) : idx
  }, [columns, correlation, sortMode, query])

  /* unique pairs ranked by strength + summary stats */
  const { pairs, meanAbs } = useMemo(() => {
    const out = []
    for (let i = 0; i < columns.length; i++)
      for (let j = i + 1; j < columns.length; j++) out.push({ i, j, v: correlation[i]?.[j] ?? 0 })
    out.sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
    const mean = out.length ? out.reduce((s, p) => s + Math.abs(p.v), 0) / out.length : 0
    return { pairs: out, meanAbs: mean }
  }, [columns, correlation])

  const active = hover || pinned
  const activeVal = active ? correlation[active.i]?.[active.j] : null

  /* tooltip follows the cursor without re-rendering */
  const placeTip = useCallback((x, y) => {
    const el = tipRef.current
    if (!el) return
    const nx = Math.min(x + 16, window.innerWidth - 230)
    const ny = Math.min(y + 16, window.innerHeight - 110)
    el.style.transform = `translate(${Math.max(8, nx)}px, ${Math.max(8, ny)}px)`
  }, [])

  const togglePin = (i, j) => setPinned((p) => (sameCell(p, i, j) ? null : { i, j }))

  const onCellKey = (e, r, c, i, j) => {
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      togglePin(i, j)
    } else if (moves[e.key]) {
      e.preventDefault()
      const [dr, dc] = moves[e.key]
      gridRef.current?.querySelector(`[data-r="${r + dr}"][data-c="${c + dc}"]`)?.focus()
    } else if (e.key === 'Escape') {
      setPinned(null)
    }
  }

  const exportCsv = () => {
    const esc = (x) => `"${String(x).replace(/"/g, '""')}"`
    const rows = [
      ['', ...order.map((i) => columns[i])],
      ...order.map((i) => [columns[i], ...order.map((j) => correlation[i][j])]),
    ]
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'correlation-matrix.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const reset = () => {
    setPalette('diverging'); setSortMode('original'); setShape('full')
    setThreshold(0); setShowValues(true); setQuery(''); setPinned(null); setAnimKey((k) => k + 1)
  }

  if (!columns.length) {
    return (
      <section className="hm" data-theme={theme}>
        <p className="hm-empty">No correlation data yet. Pass columns and a square correlation matrix.</p>
      </section>
    )
  }

  const best = pairs[0]

  return (
    <section className="hm" data-theme={theme} data-compact={!showValues}>
      {/* header */}
      <header className="hm-head">
        <div>
          <h2>Correlation matrix</h2>
          <p>{order.length} of {columns.length} features. Hover to trace a pair, click to pin it.</p>
        </div>
        <dl className="hm-stats">
          <div><dt>Mean |r|</dt><dd>{meanAbs.toFixed(2)}</dd></div>
          <div>
            <dt>Strongest pair</dt>
            <dd>{best ? `${columns[best.i]} / ${columns[best.j]}` : '-'}</dd>
          </div>
          <div><dt>Pairs above {threshold.toFixed(2)}</dt>
            <dd>{pairs.filter((p) => Math.abs(p.v) >= threshold).length}</dd></div>
        </dl>
      </header>

      {/* toolbar */}
      <div className="hm-bar">
        <input
          className="hm-search"
          type="search"
          placeholder="Filter features"
          aria-label="Filter features"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Segmented
          label="Colour palette"
          value={palette}
          onChange={setPalette}
          options={Object.entries(PALETTES).map(([k, p]) => [k, p.label])}
        />
        <Segmented
          label="Sort"
          value={sortMode}
          onChange={setSortMode}
          options={[['original', 'Original'], ['strength', 'By strength']]}
        />
        <Segmented
          label="Matrix shape"
          value={shape}
          onChange={setShape}
          options={[['full', 'Full'], ['lower', 'Lower half']]}
        />
        <label className="hm-range">
          <span>Min |r| <b>{threshold.toFixed(2)}</b></span>
          <input
            type="range" min="0" max="1" step="0.05" value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
          />
        </label>
        <Switch checked={showValues} onChange={setShowValues}>Values</Switch>
        <Switch checked={scan} onChange={setScan}>Live scan</Switch>
        <div className="hm-actions">
          <button type="button" onClick={() => setAnimKey((k) => k + 1)}>Replay</button>
          <button type="button" onClick={exportCsv}>Export CSV</button>
          <button type="button" onClick={reset}>Reset</button>
        </div>
      </div>

      <div className="hm-body">
        {/* matrix */}
        <div className="hm-stage">
          <div className="hm-scroll" ref={gridRef}>
            <table role="grid" aria-label="Correlation matrix">
              <thead>
                <tr>
                  <th className="corner" />
                  {order.map((j) => (
                    <th
                      key={j}
                      scope="col"
                      className={`hm-col${active?.j === j ? ' hot' : ''}`}
                    >
                      <span>{columns[j]}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody key={animKey}>
                {order.map((i, r) => (
                  <tr key={i}>
                    <th scope="row" className={`hm-row${active?.i === i ? ' hot' : ''}`}>
                      {columns[i]}
                    </th>
                    {order.map((j, c) => {
                      if (shape === 'lower' && c > r) return <td key={j} className="void" />
                      const v = correlation[i]?.[j] ?? 0
                      const isDiag = i === j
                      const cls = [
                        'cell',
                        pal.light(v) ? 'light' : '',
                        !isDiag && Math.abs(v) < threshold ? 'dim' : '',
                        active?.i === i || active?.j === j ? 'line' : '',
                        sameCell(pinned, i, j) ? 'pin' : '',
                        isDiag ? 'diag' : '',
                      ].join(' ')
                      return (
                        <td
                          key={j}
                          data-r={r}
                          data-c={c}
                          tabIndex={r === 0 && c === 0 ? 0 : -1}
                          className={cls}
                          style={{ background: pal.paint(v), '--d': `${(r + c) * 14}ms` }}
                          aria-label={`${columns[i]} and ${columns[j]}: ${v.toFixed(2)}`}
                          onMouseEnter={() => setHover({ i, j })}
                          onMouseMove={(e) => placeTip(e.clientX, e.clientY)}
                          onMouseLeave={() => setHover(null)}
                          onFocus={(e) => {
                            setHover({ i, j })
                            const b = e.currentTarget.getBoundingClientRect()
                            placeTip(b.right, b.bottom)
                          }}
                          onBlur={() => setHover(null)}
                          onClick={() => togglePin(i, j)}
                          onKeyDown={(e) => onCellKey(e, r, c, i, j)}
                        >
                          {showValues && v.toFixed(2)}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {!order.length && <p className="hm-empty">No feature matches "{query}".</p>}
          </div>
          {scan && <div className="hm-scan" aria-hidden="true" />}
        </div>

        {/* side panel */}
        <aside className="hm-side">
          <section className="hm-detail" aria-live="polite">
            <h3>{pinned ? 'Pinned pair' : 'Selected pair'}</h3>
            {pinned ? (
              <>
                <p className="pair">{columns[pinned.i]} / {columns[pinned.j]}</p>
                <p className="big" data-sign={correlation[pinned.i][pinned.j] >= 0 ? 'pos' : 'neg'}>
                  {correlation[pinned.i][pinned.j].toFixed(3)}
                </p>
                <p className="note">
                  {strengthOf(correlation[pinned.i][pinned.j])},{' '}
                  {correlation[pinned.i][pinned.j] >= 0 ? 'moves together' : 'moves in opposite directions'}.
                </p>
                <button type="button" className="link" onClick={() => setPinned(null)}>Unpin</button>
              </>
            ) : (
              <p className="note">Click any cell to pin it here. Press Esc to clear.</p>
            )}
          </section>

          <section className="hm-pairs">
            <h3>Strongest pairs</h3>
            <ol>
              {pairs.slice(0, 6).map((p) => (
                <li key={`${p.i}-${p.j}`}>
                  <button
                    type="button"
                    className={sameCell(pinned, p.i, p.j) ? 'on' : ''}
                    onClick={() => togglePin(p.i, p.j)}
                    onMouseEnter={() => setHover({ i: p.i, j: p.j })}
                    onMouseLeave={() => setHover(null)}
                  >
                    <span className="names">{columns[p.i]} / {columns[p.j]}</span>
                    <span className="val">{p.v.toFixed(2)}</span>
                    <span className="bar" data-sign={p.v >= 0 ? 'pos' : 'neg'}>
                      <i style={{ width: `${Math.abs(p.v) * 100}%` }} />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      {/* legend */}
      <div className="hm-legend">
        <span>-1</span>
        <div className="ramp" style={{ background: legendGradient(pal.paint) }}>
          {activeVal !== null && activeVal !== undefined && (
            <i className="marker" style={{ left: `${((activeVal + 1) / 2) * 100}%` }} />
          )}
        </div>
        <span>+1</span>
      </div>

      {/* tooltip */}
      <div ref={tipRef} className={`hm-tip${hover ? ' show' : ''}`} role="tooltip">
        {hover && (
          <>
            <strong>{columns[hover.i]} / {columns[hover.j]}</strong>
            <span className="v">{(correlation[hover.i]?.[hover.j] ?? 0).toFixed(3)}</span>
            <em>{strengthOf(correlation[hover.i]?.[hover.j] ?? 0)}</em>
          </>
        )}
      </div>
    </section>
  )
}