import { useEffect, useMemo, useState } from 'react'
import '../styles/profile.css'

const TYPE_EMOJI = { number: '🔢', string: '🔤', text: '🔤', categorical: '🏷️', date: '📅', datetime: '📅', boolean: '✅' }
const SORTS = [['order', 'Original order'], ['missing', 'Most missing'], ['unique', 'Most unique'], ['name', 'Name A–Z']]
const RING = 2 * Math.PI * 34
const fmt = (v) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 3 }) : v ?? 'n/a')
const pct = (n) => `${(n * 100).toFixed(1)}%`

function useCountUp(target = 0, ms = 900) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(target)
    let raf, start
    const step = (t) => {
      start ??= t
      const p = Math.min((t - start) / ms, 1)
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return n
}

// quick data-quality flags for one column
function flagsOf(c, rows) {
  const f = []
  if (c.missingPercent >= 30) f.push(['🕳️', 'High missing', `${c.missingPercent}% of its values are missing`])
  if (rows > 1 && c.unique <= 1) f.push(['🧊', 'Constant', 'Only one distinct value, so it adds no information'])
  if (rows > 20 && c.type !== 'number' && c.unique === rows - c.missing) f.push(['🪪', 'Looks like an ID', 'Every value is different'])
  return f
}

export default function DataProfile({ data }) {
  const profile = data.profile
  const columns = profile?.columns || []
  const rows = profile?.rows || 0

  const [picked, setPicked] = useState(0)
  const [query, setQuery] = useState('')
  const [type, setType] = useState('All')
  const [sort, setSort] = useState('order')
  const [hover, setHover] = useState(null)
  const [note, setNote] = useState('')

  // simple quality estimate: 70% completeness, 30% duplicate-free rows
  const cells = rows * columns.length
  const completeness = cells ? Math.min(1, Math.max(0, 1 - (profile?.missing || 0) / cells)) : 1
  const uniqueness = rows ? Math.min(1, Math.max(0, 1 - (profile?.duplicates || 0) / rows)) : 1
  const score = Math.round((completeness * 0.7 + uniqueness * 0.3) * 100)
  const grade = score >= 90 ? ['Excellent', '🌟'] : score >= 75 ? ['Good', '👍'] : score >= 50 ? ['Needs cleaning', '🧹'] : ['Poor', '🚧']

  const rowsCount = useCountUp(rows)
  const colsCount = useCountUp(columns.length)
  const missingCount = useCountUp(profile?.missing || 0)
  const dupCount = useCountUp(profile?.duplicates || 0)

  const types = useMemo(() => ['All', ...new Set(columns.map((c) => c.type))], [columns])

  const visible = useMemo(() => {
    const list = columns
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => (type === 'All' || c.type === type) && c.name.toLowerCase().includes(query.toLowerCase()))
    const by = { missing: (a, b) => b.c.missing - a.c.missing, unique: (a, b) => b.c.unique - a.c.unique, name: (a, b) => a.c.name.localeCompare(b.c.name) }
    return by[sort] ? list.sort(by[sort]) : list
  }, [columns, type, query, sort])

  const fixes = useMemo(() => {
    const out = []
    if (profile?.duplicates > 0) out.push(`Remove ${profile.duplicates.toLocaleString()} duplicate rows`)
    columns.forEach((c) => flagsOf(c, rows).forEach(([emoji, label]) => {
      if (label === 'High missing') out.push(`Fill or drop “${c.name}” (${c.missingPercent}% missing)`)
      if (label === 'Constant') out.push(`Drop “${c.name}”: it has a single value`)
    }))
    return out.slice(0, 3)
  }, [columns, profile, rows])

  if (!profile) return <p className="pf-empty">📭 This dataset was uploaded before profiling was added. Upload it again.</p>
  if (!columns.length) return <p className="pf-empty">🫥 No columns were found in this dataset.</p>

  const column = columns[picked] || columns[0]
  const dist = column.distribution || []
  const max = Math.max(...dist.map((d) => d.count), 1)
  const total = dist.reduce((t, d) => t + d.count, 0) || 1
  const flags = flagsOf(column, rows)
  const isNumber = column.type === 'number'

  const flash = (t) => { setNote(t); setTimeout(() => setNote(''), 2600) }
  const step = (d) => {
    if (!visible.length) return
    const pos = visible.findIndex((v) => v.i === picked)
    setPicked(visible[(pos + d + visible.length) % visible.length].i)
    setHover(null)
  }
  const onKeys = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); step(1) }
    if (e.key === 'ArrowUp') { e.preventDefault(); step(-1) }
  }

  const copyColumn = async () => {
    const lines = [`${column.name} (${column.type})`, `Missing: ${column.missing} (${column.missingPercent}%)`, `Unique: ${column.unique}`,
      ...Object.entries(column.stats || {}).map(([k, v]) => `${k}: ${fmt(v)}`)]
    try { await navigator.clipboard.writeText(lines.join('\n')); flash('📋 Column summary copied') }
    catch { flash('Copy failed. Select the text and copy it manually.') }
  }

  const exportCsv = () => {
    const csv = ['name,type,missing,missing_percent,unique', ...columns.map((c) => `"${c.name.replace(/"/g, '""')}",${c.type},${c.missing},${c.missingPercent},${c.unique}`)].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'column-profile.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    flash('⬇️ CSV downloaded')
  }

  return (
    <div className="pf">
      <section className="pf-hero">
        <div className="pf-quality">
          <svg viewBox="0 0 80 80" role="img" aria-label={`Data quality ${score} out of 100`}>
            <circle cx="40" cy="40" r="34" className="pf-ring-bg" />
            <circle cx="40" cy="40" r="34" className="pf-ring-fg" style={{ '--c': RING, '--off': RING * (1 - score / 100) }} />
            <text x="40" y="46" textAnchor="middle">{score}</text>
          </svg>
          <div>
            <h3>{grade[1]} {grade[0]}</h3>
            <p>{pct(completeness)} complete · {pct(uniqueness)} duplicate-free</p>
            <small>Estimate: 70% completeness, 30% duplicate-free rows.</small>
          </div>
        </div>

        <p className="pf-summary" aria-label="Dataset summary">
          <span style={{ '--d': '0ms' }}><em>📄</em><b>{rowsCount.toLocaleString()}</b>rows</span>
          <span style={{ '--d': '80ms' }}><em>🧱</em><b>{colsCount}</b>columns</span>
          <span style={{ '--d': '160ms' }}><em>🕳️</em><b>{missingCount.toLocaleString()}</b>missing values</span>
          <span style={{ '--d': '240ms' }}><em>👯</em><b>{dupCount.toLocaleString()}</b>duplicate rows</span>
        </p>

        {fixes.length > 0 && (
          <ul className="pf-fixes" aria-label="Suggested clean-up">
            <li className="pf-fixes-title">🧹 Fix these first</li>
            {fixes.map((f) => <li key={f}>{f}</li>)}
          </ul>
        )}
      </section>

      <div className="pf-layout">
        <section className="pf-cols" aria-label="Columns">
          <div className="pf-controls">
            <input type="search" placeholder="🔎 Search columns" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search columns" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort columns">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="pf-chips" role="group" aria-label="Filter by type">
            {types.map((t) => (
              <button key={t} aria-pressed={type === t} onClick={() => setType(t)}>{t === 'All' ? '✨ All' : `${TYPE_EMOJI[t] || '🏷️'} ${t}`}</button>
            ))}
          </div>

          <div className="pf-scroll" onKeyDown={onKeys}>
            <table>
              <thead><tr><th>Column</th><th>Type</th><th>Missing</th><th>Unique</th></tr></thead>
              <tbody>
                {visible.map(({ c, i }, n) => (
                  <tr key={c.name} className={i === picked ? 'pf-active' : ''} style={{ '--n': n }}>
                    <td>
                      <button onClick={() => { setPicked(i); setHover(null) }} aria-current={i === picked ? 'true' : undefined}>
                        {c.name}
                        {flagsOf(c, rows).map(([emoji, label]) => <span key={label} title={label}>{emoji}</span>)}
                      </button>
                    </td>
                    <td><span className="pf-type">{TYPE_EMOJI[c.type] || '🏷️'} {c.type}</span></td>
                    <td>
                      <div className="pf-miss"><i style={{ width: `${Math.min(c.missingPercent, 100)}%` }} data-high={c.missingPercent >= 30} /></div>
                      <small>{c.missing} ({c.missingPercent}%)</small>
                    </td>
                    <td>{c.unique.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visible.length && <p className="pf-empty">🙈 No columns match your search.</p>}
          </div>
          <p className="pf-hint">Tip: click a column, then use ↑ ↓ to move through the list.</p>
        </section>

        <section className="pf-detail" key={column.name} aria-label={`Details for ${column.name}`}>
          <header>
            <div>
              <h3>{TYPE_EMOJI[column.type] || '🏷️'} {column.name}</h3>
              <p>{column.type} column · {column.unique.toLocaleString()} unique values</p>
            </div>
            <div className="pf-step">
              <button onClick={() => step(-1)} aria-label="Previous column">←</button>
              <button onClick={() => step(1)} aria-label="Next column">→</button>
            </div>
          </header>

          {flags.length > 0 && (
            <div className="pf-flags">
              {flags.map(([emoji, label, why]) => <span key={label} title={why}>{emoji} {label}: {why}</span>)}
            </div>
          )}

          <dl>
            {Object.entries(column.stats || {}).map(([k, v], i) => (
              <div key={k} style={{ '--d': `${i * 50}ms` }}><dt>{k}</dt><dd>{fmt(v)}</dd></div>
            ))}
          </dl>

          <h4>{isNumber ? '📈 Distribution' : '🏆 Most common values'}</h4>
          {!dist.length && <p className="pf-empty">🫥 This column has no values.</p>}

          {isNumber && dist.length > 0 && (
            <>
              <div className="pf-hist" role="group" aria-label="Histogram">
                {dist.map((d, i) => (
                  <button key={i} style={{ '--h': `${(d.count / max) * 100}%`, '--i': i }} className={hover === i ? 'on' : ''}
                    aria-label={`${d.label}: ${d.count}`}
                    onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}><i /></button>
                ))}
              </div>
              <div className="pf-axis"><span>{dist[0].label}</span><span>{dist[dist.length - 1].label}</span></div>
              <p className="pf-readout" aria-live="polite">
                {hover != null ? <><b>{dist[hover].label}</b> · {dist[hover].count.toLocaleString()} values ({pct(dist[hover].count / total)})</> : 'Hover or focus a bar to see its range and count.'}
              </p>
            </>
          )}

          {!isNumber && dist.map((d, i) => (
            <div className="pf-row" key={i} style={{ '--i': i }}>
              <span>{d.label}</span>
              <div><i style={{ width: `${(d.count / max) * 100}%` }} data-top={i === 0} /></div>
              <b>{pct(d.count / total)}</b>
              <small>{d.count.toLocaleString()}</small>
            </div>
          ))}

          <footer className="pf-tools">
            <button onClick={copyColumn}>📋 Copy column summary</button>
            <button onClick={exportCsv}>⬇️ Export all columns as CSV</button>
            <span role="status">{note}</span>
          </footer>
        </section>
      </div>
    </div>
  )
}
