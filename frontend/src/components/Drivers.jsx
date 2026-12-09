import { useEffect, useMemo, useRef, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine, LabelList, CartesianGrid } from 'recharts'
import { COLORS, downloadCsv } from '../utils/helpers'
import '../styles/Drivers.css'

const RING = 264
const fmt = (v) => (v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(2) : v.toFixed(3))
const pct = (v) => `${(v * 100).toFixed(1)}%`
const tier = (s) => (s >= 0.66 ? 'high' : s >= 0.33 ? 'mid' : 'low')
const short = (s, n = 18) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s))
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function useCountUp(target, ms = 900) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (reducedMotion()) return setVal(target)
    let raf, start
    const tick = (t) => {
      start ??= t
      const p = Math.min((t - start) / ms, 1)
      setVal(target * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return val
}

function Stat({ icon, label, value, decimals = 0, suffix = '', delay }) {
  const n = useCountUp(typeof value === 'number' ? value : 0)
  return (
    <span style={{ '--d': `${delay}ms` }}>
      <em aria-hidden="true">{icon}</em>
      <b>{typeof value === 'number' ? `${n.toFixed(decimals)}${suffix}` : value}</b>
      {label}
    </span>
  )
}

function Tip({ active, payload }) {
  if (!active || !payload?.length) return null
  const r = payload[0].payload
  return (
    <div className="dr-tip">
      <b>{r.feature}</b>
      <span>Mean |SHAP| <em>{fmt(r.value)}</em></span>
      <span>Share of influence <em>{pct(r.share)}</em></span>
      <span>Rank <em>#{r.rank}</em></span>
    </div>
  )
}

export default function Drivers({ data }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('desc')
  const [top, setTop] = useState(10)
  const [percent, setPercent] = useState(false)
  const [showAvg, setShowAvg] = useState(true)
  const [view, setView] = useState('chart')
  const [sel, setSel] = useState(null)
  const [toast, setToast] = useState('')
  const searchRef = useRef(null)
  const reduced = useMemo(reducedMotion, [])

  const ranked = useMemo(() => {
    const clean = (data?.shap || [])
      .map((d) => ({ feature: String(d.feature), value: Math.abs(Number(d.value)) }))
      .filter((d) => Number.isFinite(d.value))
      .sort((a, b) => b.value - a.value)
    const total = clean.reduce((s, d) => s + d.value, 0)
    let run = 0
    return clean.map((d, i) => {
      run += d.value
      return { ...d, rank: i + 1, share: total ? d.value / total : 0, cum: total ? run / total : 0 }
    })
  }, [data])

  const n = ranked.length
  const total = useMemo(() => ranked.reduce((s, d) => s + d.value, 0), [ranked])
  const max = ranked[0]?.value || 0
  const mean = n ? total / n : 0
  const k80 = ranked.findIndex((r) => r.cum >= 0.8) + 1
  const top3 = ranked.slice(0, 3).reduce((s, r) => s + r.share, 0)
  const topCount = Math.min(top, Math.max(n, 1))

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = q ? ranked.filter((r) => r.feature.toLowerCase().includes(q)) : [...ranked]
    if (sort === 'asc') list.reverse()
    if (sort === 'name') list.sort((a, b) => a.feature.localeCompare(b.feature, undefined, { numeric: true }))
    return list.slice(0, topCount)
  }, [ranked, query, sort, topCount])

  const chartRows = useMemo(() => rows.map((r) => ({ ...r, display: percent ? r.share * 100 : r.value })), [rows, percent])
  const shownShare = rows.reduce((s, r) => s + r.share, 0)
  const picked = sel ? ranked.find((r) => r.feature === sel) : null

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        e.preventDefault()
        searchRef.current?.focus()
      }
      if (e.key === 'Escape') setSel(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 1800)
    return () => clearTimeout(t)
  }, [toast])

  if (!n) {
    return (
      <div className="dr dr-clean" role="status">
        <svg viewBox="0 0 64 64" width="84" height="84" aria-hidden="true">
          <rect className="dr-eb" x="10" y="38" width="10" height="16" rx="3" />
          <rect className="dr-eb" x="27" y="26" width="10" height="28" rx="3" style={{ animationDelay: '.15s' }} />
          <rect className="dr-eb" x="44" y="14" width="10" height="40" rx="3" style={{ animationDelay: '.3s' }} />
        </svg>
        <h3>No driver data</h3>
        <p>No SHAP values were found for this dataset.</p>
      </div>
    )
  }

  const toggle = (f) => setSel((s) => (s === f ? null : f))
  const step = (d) => {
    const i = ranked.findIndex((r) => r.feature === sel)
    setSel(ranked[(i + d + n) % n].feature)
  }
  const reset = () => { setQuery(''); setSort('desc'); setTop(10); setPercent(false); setShowAvg(true); setSel(null) }

  const exportCsv = () =>
    downloadCsv('drivers.csv', rows.map((r) => ({
      rank: r.rank,
      feature: r.feature,
      mean_abs_shap: +r.value.toFixed(6),
      share_pct: +(r.share * 100).toFixed(2),
      cumulative_pct: +(r.cum * 100).toFixed(2),
    })))

  const copySummary = async () => {
    const lines = ranked.slice(0, 5).map((r) => `${r.rank}. ${r.feature} (${pct(r.share)})`)
    const text = `Top drivers (${n} features, ${k80} explain 80%):\n${lines.join('\n')}`
    try { await navigator.clipboard.writeText(text); setToast('Summary copied') } catch { setToast('Copy not available') }
  }

  const labelW = Math.min(150, Math.max(84, Math.max(...chartRows.map((r) => Math.min(r.feature.length, 18))) * 6.6))
  const height = Math.max(240, chartRows.length * 36 + 50)
  const avgX = percent ? 100 / n : mean

  const split = [...ranked.slice(0, 6).map((r, i) => ({ key: r.feature, label: r.feature, share: r.share, c: `hsl(${235 + i * 24} 72% ${56 - i * 2}%)` }))]
  const rest = 1 - ranked.slice(0, 6).reduce((s, r) => s + r.share, 0)
  if (n > 6 && rest > 0.001) split.push({ key: null, label: `${n - 6} others`, share: rest, c: '#aab0d4' })

  return (
    <section className="dr" aria-label="Feature drivers">
      <p className="dr-note">Mean absolute SHAP value: how strongly each feature influences predictions. It shows influence size, not direction.</p>

      <p className="dr-summary">
        <Stat icon="🧬" label="features analysed" value={n} delay={0} />
        <Stat icon="🏆" label={`top driver (${pct(ranked[0].share)})`} value={short(ranked[0].feature, 14)} delay={80} />
        <Stat icon="🎯" label="influence from top 3" value={top3 * 100} decimals={1} suffix="%" delay={160} />
        <Stat icon="⚡" label="features explain 80%" value={k80} delay={240} />
      </p>

      <div className="dr-controls">
        <label className="dr-search">
          <span aria-hidden="true">🔍</span>
          <input ref={searchRef} type="search" placeholder="Search features…  (press /)" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search features" />
        </label>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort features">
          <option value="desc">Highest first</option>
          <option value="asc">Lowest first</option>
          <option value="name">A → Z</option>
        </select>
      </div>

      <div className="dr-chips" role="group" aria-label="Display options">
        <button aria-pressed={view === 'chart'} onClick={() => setView('chart')}>📊 Chart</button>
        <button aria-pressed={view === 'list'} onClick={() => setView('list')}>☰ List</button>
        <button aria-pressed={percent} onClick={() => setPercent((v) => !v)}>% Share</button>
        <button aria-pressed={showAvg} onClick={() => setShowAvg((v) => !v)}>┆ Average line</button>
      </div>

      <label className="dr-slider">
        <span>Show top <b>{topCount}</b> of {n} features</span>
        <input type="range" min="1" max={n} step="1" value={topCount} onChange={(e) => setTop(+e.target.value)} disabled={n < 2} />
      </label>

      <div className="dr-rel">
        <div className="dr-panel">
          {!rows.length && <p className="dr-none">No features match “{query}”.</p>}

          {rows.length > 0 && view === 'chart' && (
            <div key={`${sort}-${rows.length}-${percent}-${query}`} className="dr-chart" style={{ height }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartRows} layout="vertical" margin={{ top: 6, right: 54, bottom: 6, left: 0 }} barCategoryGap="22%">
                  <defs>
                    <linearGradient id="drGrad" x1="0" x2="1" y1="0" y2="0">
                      <stop offset="0%" stopColor={COLORS[0]} stopOpacity=".55" />
                      <stop offset="100%" stopColor={COLORS[0]} stopOpacity="1" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid horizontal={false} stroke="#dcdff2" strokeDasharray="3 6" />
                  <XAxis type="number" tick={{ fill: '#5b607d', fontSize: 12 }} axisLine={false} tickLine={false} unit={percent ? '%' : ''} tickFormatter={(v) => (percent ? Math.round(v) : +v.toFixed(2))} />
                  <YAxis type="category" dataKey="feature" width={labelW} tick={{ fill: '#141a3d', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => short(v)} interval={0} />
                  <Tooltip content={<Tip />} cursor={{ fill: 'rgba(52,70,196,.07)' }} />
                  {showAvg && (
                    <ReferenceLine x={avgX} stroke={COLORS[1]} strokeDasharray="5 5" strokeWidth={1.5} label={{ value: 'avg', position: 'top', fill: COLORS[1], fontSize: 11 }} />
                  )}
                  <Bar
                    dataKey="display"
                    radius={[0, 10, 10, 0]}
                    isAnimationActive={!reduced}
                    animationDuration={950}
                    animationEasing="ease-out"
                    onClick={(d) => toggle(d.feature ?? d.payload?.feature)}
                    style={{ cursor: 'pointer' }}
                  >
                    {chartRows.map((r) => (
                      <Cell key={r.feature} fill={sel === r.feature ? COLORS[1] : 'url(#drGrad)'} fillOpacity={sel && sel !== r.feature ? 0.28 : 1} />
                    ))}
                    <LabelList dataKey="display" position="right" fill="#141a3d" fontSize={11} formatter={(v) => (percent ? `${v.toFixed(1)}%` : fmt(v))} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {rows.length > 0 && view === 'list' && (
            <ol className="dr-list">
              {rows.map((r, i) => (
                <li key={r.feature} style={{ '--i': Math.min(i, 14) }}>
                  <button className={`dr-item${sel === r.feature ? ' sel' : ''}`} onClick={() => toggle(r.feature)} aria-pressed={sel === r.feature}>
                    <span className="dr-rank">#{r.rank}</span>
                    <span className="dr-name">{r.feature}</span>
                    <span className="dr-val">{percent ? pct(r.share) : fmt(r.value)}</span>
                    <span className={`dr-bar ${tier(max ? r.value / max : 0)}`} style={{ '--s': max ? r.value / max : 0 }} aria-hidden="true"><i /></span>
                  </button>
                </li>
              ))}
            </ol>
          )}

          <h3>Influence split</h3>
          <div className="dr-split" role="group" aria-label="Share of total influence">
            {split.map((s, i) => (
              <button
                key={s.label}
                className={sel && sel === s.key ? 'on' : ''}
                style={{ flexGrow: s.share * 100, '--c': s.c, '--i': i }}
                onClick={() => s.key && toggle(s.key)}
                disabled={!s.key}
                title={`${s.label}: ${pct(s.share)}`}
              >
                {s.share > 0.07 ? pct(s.share) : ''}
              </button>
            ))}
          </div>
          <p className="dr-legend">
            {split.map((s) => (
              <span key={s.label}><i style={{ background: s.c }} />{short(s.label, 14)}</span>
            ))}
          </p>
        </div>

        <aside className="dr-focus" aria-live="polite">
          <div key={picked ? picked.feature : 'all'} className="dr-focus-in">
            <svg className="dr-ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle className="dr-ring-bg" cx="50" cy="50" r="42" />
              <circle className="dr-ring-fg" cx="50" cy="50" r="42" style={{ '--p': picked ? picked.share : shownShare }} />
              <text x="50" y="49" className="dr-ring-big">{pct(picked ? picked.share : shownShare)}</text>
              <text x="50" y="64" className="dr-ring-small">{picked ? 'of total' : 'shown'}</text>
            </svg>

            {picked ? (
              <>
                <h4>{picked.feature}</h4>
                <span className={`dr-tier ${tier(picked.value / max)}`}>{tier(picked.value / max)} impact</span>
                <dl className="dr-facts">
                  <div><dt>Rank</dt><dd>#{picked.rank} of {n}</dd></div>
                  <div><dt>Mean |SHAP|</dt><dd>{fmt(picked.value)}</dd></div>
                  <div><dt>vs average</dt><dd>{mean ? (picked.value / mean).toFixed(1) : '—'}×</dd></div>
                  <div><dt>Cumulative</dt><dd>{pct(picked.cum)}</dd></div>
                </dl>
                <span className={`dr-gauge ${tier(picked.value / max)}`} style={{ '--s': picked.value / max }} aria-hidden="true"><i /></span>
                <div className="dr-step">
                  <button onClick={() => step(-1)}>‹ Previous</button>
                  <button onClick={() => step(1)}>Next ›</button>
                  <button onClick={() => setSel(null)}>Clear</button>
                </div>
              </>
            ) : (
              <>
                <h4>Key insight</h4>
                <p className="dr-insight">
                  <b>{ranked[0].feature}</b> leads with {pct(ranked[0].share)} of all influence. Just {k80} of {n} {n === 1 ? 'feature' : 'features'} explain 80% of the model’s behaviour.
                </p>
                <p className="dr-hint">Select a bar, row or segment to inspect a feature. Press Esc to clear.</p>
              </>
            )}
          </div>
        </aside>
      </div>

      <div className="dr-tools">
        <button onClick={reset}>↺ Reset</button>
        <button onClick={copySummary}>📋 Copy summary</button>
        <button onClick={exportCsv} disabled={!rows.length}>⬇ Export CSV ({rows.length})</button>
      </div>

      <div className={`dr-toast${toast ? ' show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </section>
  )
}