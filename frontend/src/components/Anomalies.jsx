import { useEffect, useMemo, useRef, useState } from 'react'
import { downloadCsv } from '../utils/helpers'
import '../styles/Anomalies.css'

const PAGE = 10
const CATEGORY_KEYS = ['column', 'field', 'type', 'reason', 'kind', 'category']
const SCORE_KEYS = ['score', 'zscore', 'z_score', 'severity', 'deviation']
const isNum = (v) => typeof v === 'number' && Number.isFinite(v)

function useCountUp(target, ms = 900) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setVal(target)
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

function Stat({ icon, label, value, decimals = 0, delay }) {
  const n = useCountUp(typeof value === 'number' ? value : 0)
  return (
    <span style={{ '--d': `${delay}ms` }}>
      <em aria-hidden="true">{icon}</em>
      <b>{typeof value === 'number' ? n.toFixed(decimals) : value}</b>
      {label}
    </span>
  )
}

export default function Anomalies({ data: { anomalies } }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(null)
  const [sort, setSort] = useState({ key: null, dir: 'desc' })
  const [selected, setSelected] = useState(() => new Set())
  const [open, setOpen] = useState(null)
  const [visible, setVisible] = useState(PAGE)
  const [heat, setHeat] = useState(true)
  const [compact, setCompact] = useState(false)
  const [toast, setToast] = useState('')
  const searchRef = useRef(null)

  const keys = useMemo(() => (anomalies.length ? Object.keys(anomalies[0]) : []), [anomalies])
  const catKey = useMemo(() => CATEGORY_KEYS.find((k) => keys.includes(k)), [keys])
  const scoreKey = useMemo(() => SCORE_KEYS.find((k) => keys.includes(k)), [keys])
  const idOf = (a, i) => a.row ?? i

  // numeric ranges for heatmap + severity
  const ranges = useMemo(() => {
    const r = {}
    keys.forEach((k) => {
      const nums = anomalies.map((a) => a[k]).filter(isNum)
      if (nums.length > 1 && k !== 'row') r[k] = { min: Math.min(...nums), max: Math.max(...nums) }
    })
    return r
  }, [anomalies, keys])

  const maxScore = useMemo(() => {
    if (!scoreKey) return 0
    return Math.max(...anomalies.map((a) => Math.abs(a[scoreKey])).filter(Number.isFinite), 0)
  }, [anomalies, scoreKey])

  const severity = (a) => {
    if (!scoreKey || !maxScore || !isNum(a[scoreKey])) return null
    const s = Math.abs(a[scoreKey]) / maxScore
    return { s, band: s >= 0.66 ? 'high' : s >= 0.33 ? 'mid' : 'low' }
  }

  const categories = useMemo(() => {
    if (!catKey) return []
    const m = new Map()
    anomalies.forEach((a) => m.set(a[catKey], (m.get(a[catKey]) || 0) + 1))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [anomalies, catKey])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = anomalies.map((a, i) => ({ a, id: idOf(a, i), i }))
    if (category !== null) list = list.filter(({ a }) => a[catKey] === category)
    if (q) list = list.filter(({ a }) => Object.values(a).some((v) => String(v).toLowerCase().includes(q)))
    if (sort.key) {
      const m = sort.dir === 'asc' ? 1 : -1
      list = [...list].sort((x, y) => {
        const p = x.a[sort.key], r = y.a[sort.key]
        return (isNum(p) && isNum(r) ? p - r : String(p).localeCompare(String(r), undefined, { numeric: true })) * m
      })
    }
    return list
  }, [anomalies, query, category, sort, catKey])

  useEffect(() => setVisible(PAGE), [query, category, sort])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 1800)
    return () => clearTimeout(t)
  }, [toast])

  if (!anomalies.length) {
    return (
      <div className="an an-clean" role="status">
        <svg viewBox="0 0 52 52" width="84" height="84" aria-hidden="true">
          <circle className="an-ring" cx="26" cy="26" r="23" fill="none" strokeWidth="3" />
          <path className="an-tick" d="M15 27l8 8 15-17" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h3>All clear</h3>
        <p>No anomalies found in this dataset.</p>
      </div>
    )
  }

  const toggleSort = (k) =>
    setSort((s) => (s.key !== k ? { key: k, dir: 'desc' } : s.dir === 'desc' ? { key: k, dir: 'asc' } : { key: null, dir: 'desc' }))

  const toggleSel = (id) =>
    setSelected((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })

  const shown = rows.slice(0, visible)
  const allShownSelected = shown.length > 0 && shown.every((r) => selected.has(r.id))
  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s)
      shown.forEach((r) => (allShownSelected ? n.delete(r.id) : n.add(r.id)))
      return n
    })

  const copy = async (a) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(a, null, 2))
      setToast('Copied row as JSON')
    } catch {
      setToast('Copy not available')
    }
  }

  const exportSelected = () =>
    downloadCsv('anomalies-selected.csv', anomalies.filter((a, i) => selected.has(idOf(a, i))))

  const topCat = categories[0]
  const heatStyle = (k, v) => {
    if (!heat || !ranges[k] || !isNum(v)) return undefined
    const { min, max } = ranges[k]
    return { '--h': max === min ? 0 : (v - min) / (max - min) }
  }
  const arrow = (k) => (sort.key === k ? (sort.dir === 'asc' ? '▲' : '▼') : '↕')

  return (
    <section className={`an${compact ? ' compact' : ''}`} aria-label="Anomalies">
      <p className="an-summary">
        <Stat icon="🚨" label="anomalies found" value={anomalies.length} delay={0} />
        <Stat icon="🧬" label="fields per record" value={keys.length} delay={80} />
        <Stat
          icon="🎯"
          label={topCat ? `most flagged (${catKey})` : 'currently shown'}
          value={topCat ? String(topCat[0]) : rows.length}
          delay={160}
        />
        <Stat
          icon="⚡"
          label={scoreKey ? `peak ${scoreKey}` : 'selected'}
          value={scoreKey ? maxScore : selected.size}
          decimals={scoreKey && !Number.isInteger(maxScore) ? 2 : 0}
          delay={240}
        />
      </p>

      <div className="an-controls">
        <label className="an-search">
          <span aria-hidden="true">🔍</span>
          <input
            ref={searchRef}
            type="search"
            placeholder="Search anomalies…  (press /)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search anomalies"
          />
        </label>
        <button className="an-toggle" aria-pressed={heat} onClick={() => setHeat((v) => !v)}>🔥 Heatmap</button>
        <button className="an-toggle" aria-pressed={compact} onClick={() => setCompact((v) => !v)}>↕ Compact</button>
        <button className="an-primary" onClick={() => downloadCsv('anomalies.csv', rows.map((r) => r.a))}>
          ⬇ CSV ({rows.length})
        </button>
      </div>

      {categories.length > 1 && (
        <div className="an-chips" role="group" aria-label={`Filter by ${catKey}`}>
          <button aria-pressed={category === null} onClick={() => setCategory(null)}>All <b>{anomalies.length}</b></button>
          {categories.map(([c, n], i) => (
            <button
              key={String(c)}
              style={{ '--i': i }}
              aria-pressed={category === c}
              onClick={() => setCategory(category === c ? null : c)}
            >
              {String(c)} <b>{n}</b>
            </button>
          ))}
        </div>
      )}

      <div className="an-scroll">
        <table>
          <thead>
            <tr>
              <th className="an-chk">
                <input type="checkbox" checked={allShownSelected} onChange={toggleAll} aria-label="Select all visible rows" />
              </th>
              {scoreKey && <th>Severity</th>}
              {keys.map((k) => (
                <th key={k} aria-sort={sort.key === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="an-th" onClick={() => toggleSort(k)}>
                    {k} <i className={sort.key === k ? 'on' : ''}>{arrow(k)}</i>
                  </button>
                </th>
              ))}
              <th aria-label="Details" />
            </tr>
          </thead>
          <tbody>
            {shown.map(({ a, id }, i) => {
              const sev = severity(a)
              const isOpen = open === id
              return [
                <tr
                  key={id}
                  className={`an-row${selected.has(id) ? ' sel' : ''}${isOpen ? ' open' : ''}`}
                  style={{ '--i': Math.min(i, 12) }}
                >
                  <td className="an-chk">
                    <input type="checkbox" checked={selected.has(id)} onChange={() => toggleSel(id)} aria-label={`Select row ${id}`} />
                  </td>
                  {scoreKey && (
                    <td>
                      {sev && (
                        <span className={`an-sev ${sev.band}`} title={`${scoreKey}: ${a[scoreKey]}`}>
                          <span className="an-gauge" style={{ '--s': sev.s }}><i /></span>
                          <em>{sev.band}</em>
                        </span>
                      )}
                    </td>
                  )}
                  {keys.map((k) => (
                    <td key={k} className={heatStyle(k, a[k]) ? 'an-heat' : ''} style={heatStyle(k, a[k])}>
                      {String(a[k])}
                    </td>
                  ))}
                  <td>
                    <button
                      className="an-more"
                      aria-expanded={isOpen}
                      aria-label={isOpen ? 'Hide details' : 'Show details'}
                      onClick={() => setOpen(isOpen ? null : id)}
                    >
                      ›
                    </button>
                  </td>
                </tr>,
                isOpen && (
                  <tr key={`${id}-d`} className="an-detail">
                    <td colSpan={keys.length + (scoreKey ? 3 : 2)}>
                      <div className="an-detail-in">
                        <dl>
                          {keys.map((k) => (
                            <div key={k}>
                              <dt>{k}</dt>
                              <dd>{String(a[k])}</dd>
                            </div>
                          ))}
                        </dl>
                        <button className="an-ghost" onClick={() => copy(a)}>📋 Copy JSON</button>
                      </div>
                    </td>
                  </tr>
                ),
              ]
            })}
          </tbody>
        </table>
        {!rows.length && <p className="an-none">No anomalies match your filters.</p>}
      </div>

      <div className="an-foot">
        <span>Showing {shown.length} of {rows.length}</span>
        {visible < rows.length && (
          <button className="an-ghost" onClick={() => setVisible((v) => v + PAGE)}>Show {Math.min(PAGE, rows.length - visible)} more</button>
        )}
      </div>

      <div className={`an-bar${selected.size ? ' show' : ''}`} role="region" aria-label="Selection actions">
        <b>{selected.size}</b> selected
        <button onClick={exportSelected}>⬇ Export</button>
        <button onClick={() => setSelected(new Set())}>Clear</button>
      </div>

      <div className={`an-toast${toast ? ' show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </section>
  )
}