import { useState } from 'react'
import '../styles/explain.css'

const TABS = [
  ['anomalies', 'Unusual records'],
  ['predictions', 'Predictions'],
  ['patterns', 'Patterns'],
]

const signed = (n) => `${n > 0 ? '+' : ''}${n}`
const isNum = (v) => v !== '' && v !== null && Number.isFinite(Number(v))

const strongest = (reasons) =>
  [...reasons].sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect))

function summarise(reasons) {
  const [top] = strongest(reasons)
  if (!top) return 'No feature effects were recorded for this record.'
  return `${top.feature} = ${top.value} had the largest effect (${signed(top.effect)}).`
}

function Record({ record, kind, maxScore, open, onToggle, onCopy, focus, index }) {
  const [hover, setHover] = useState(null)
  const reasons = strongest(record.reasons)
  const max = Math.max(...reasons.map((r) => Math.abs(r.effect)), 0.0001)
  const isAnomaly = kind === 'anomalies'
  const numeric = !isAnomaly && isNum(record.predicted) && isNum(record.actual)
  const match = String(record.predicted) === String(record.actual)
  const gap = numeric ? Math.abs(record.predicted - record.actual) : null
  const bodyId = `ex-${kind}-${record.row}`

  return (
    <li className={`ex-card${open ? ' open' : ''}`} style={{ '--i': Math.min(index, 12) }}>
      <button className="ex-head" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
        {isAnomaly ? (
          <span className="ex-ring" style={{ '--p': Math.abs(record.score) / maxScore }}>
            <span>{record.row}</span>
          </span>
        ) : (
          <span className={`ex-badge ${match ? 'ok' : numeric ? 'near' : 'miss'}`}>{record.row}</span>
        )}
        <span className="ex-title">
          <b>
            {isAnomaly
              ? `Row ${record.row}, anomaly score ${record.score}`
              : `Row ${record.row}: predicted ${record.predicted}, actual ${record.actual}`}
          </b>
          <small>
            {summarise(record.reasons)}
            {numeric && ` Off by ${Number(gap.toFixed(4))}.`}
          </small>
        </span>
        <span className="ex-chevron" aria-hidden="true" />
      </button>

      <div className="ex-body" id={bodyId}>
        <div className="ex-clip">
          <div className="ex-axis">
            <span>Pushes down</span>
            <span>Pushes up</span>
          </div>
          {reasons.map((r, i) => (
            <div
              className={`ex-row${focus === r.feature ? ' hit' : ''}${hover && hover !== r.feature ? ' dim' : ''}`}
              key={r.feature}
              style={{ '--j': i, '--s': Math.abs(r.effect) / max }}
              onMouseEnter={() => setHover(r.feature)}
              onMouseLeave={() => setHover(null)}
            >
              <span className="ex-label">{r.feature} = {r.value}</span>
              <span className="ex-track">
                <i className={r.effect < 0 ? 'down' : 'up'} />
              </span>
              <small>{signed(r.effect)}</small>
            </div>
          ))}
          <button className="ex-ghost" onClick={() => onCopy(record)}>Copy explanation</button>
        </div>
      </div>
    </li>
  )
}

export default function Explain({ data }) {
  const [tab, setTab] = useState('anomalies')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('original')
  const [focus, setFocus] = useState(null)
  const [open, setOpen] = useState(() => new Set())
  const [toast, setToast] = useState({ text: '', id: 0 })
  const a = data.advanced

  if (!a) {
    return (
      <div className="ex ex-empty">
        <h3>No explanations yet</h3>
        <p>Upload this dataset again to see predictions and explanations.</p>
      </div>
    )
  }

  const isRecords = tab !== 'patterns'
  const source = isRecords ? a[tab] : []
  const maxScore = Math.max(...a.anomalies.map((r) => Math.abs(r.score)), 0.0001)

  const totals = {}
  source.forEach((r) =>
    r.reasons.forEach((x) => {
      totals[x.feature] = (totals[x.feature] || 0) + Math.abs(x.effect)
    }),
  )
  const drivers = Object.entries(totals).sort((x, y) => y[1] - x[1]).slice(0, 5)

  const q = query.trim().toLowerCase()
  const strength = (r) => Math.max(0, ...r.reasons.map((x) => Math.abs(x.effect)))
  const list = source
    .filter((r) => !focus || r.reasons.some((x) => x.feature === focus))
    .filter((r) =>
      !q ||
      `row ${r.row} ${r.reasons.map((x) => `${x.feature} ${x.value}`).join(' ')}`.toLowerCase().includes(q),
    )
  if (sort === 'row') list.sort((x, y) => x.row - y.row)
  if (sort === 'effect') list.sort((x, y) => strength(y) - strength(x))

  const patterns = data.insights.filter((i) => `${i.title} ${i.why}`.toLowerCase().includes(q))
  const keyOf = (r) => `${tab}-${r.row}`
  const allOpen = list.length > 0 && list.every((r) => open.has(keyOf(r)))
  const notify = (text) => setToast((t) => ({ text, id: t.id + 1 }))

  const switchTab = (next) => {
    setTab(next)
    setQuery('')
    setFocus(null)
  }

  const toggle = (key) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })

  const toggleAll = () =>
    setOpen((prev) => {
      const next = new Set(prev)
      list.forEach((r) => (allOpen ? next.delete(keyOf(r)) : next.add(keyOf(r))))
      return next
    })

  const copy = async (record) => {
    const lines = strongest(record.reasons).map((r) => `${r.feature} = ${r.value}: ${signed(r.effect)}`)
    try {
      await navigator.clipboard.writeText([`Row ${record.row}`, ...lines].join('\n'))
      notify('Explanation copied')
    } catch {
      notify('Copy failed. Allow clipboard access and try again.')
    }
  }

  const download = () => {
    const cell = (v) => `"${String(v).replace(/"/g, '""')}"`
    const rows = list.flatMap((r) => r.reasons.map((x) => [r.row, x.feature, x.value, x.effect]))
    const csv = [['row', 'feature', 'value', 'effect'], ...rows].map((r) => r.map(cell).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${tab}-explanations.csv`
    link.click()
    URL.revokeObjectURL(url)
    notify('CSV downloaded')
  }

  const counts = { anomalies: a.anomalies.length, predictions: a.predictions.length, patterns: data.insights.length }

  return (
    <div className="ex">
      <nav className="ex-tabs" style={{ '--t': TABS.findIndex(([id]) => id === tab) }}>
        <span className="ex-glider" aria-hidden="true" />
        {TABS.map(([id, label]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => switchTab(id)}>
            {label} <em>{counts[id]}</em>
          </button>
        ))}
      </nav>

      <header className="ex-intro">
        {tab === 'anomalies' && (
          <>
            <h3>Why these records are unusual</h3>
            <p>Positive values push a record towards being unusual; negative values push against it.</p>
          </>
        )}
        {tab === 'predictions' && (
          <>
            <h3>Predictions for {a.model.target}</h3>
            <div className="ex-model">
              <div><span>Model {a.model.metric}</span><b>{a.model.score}</b></div>
              <div><span>Simple baseline</span><b>{a.model.baseline}</b></div>
            </div>
          </>
        )}
        {tab === 'patterns' && <h3>Why these patterns were identified</h3>}
      </header>

      {isRecords && drivers.length > 0 && (
        <section className="ex-drivers">
          <p>Strongest drivers in these records. Select one to filter.</p>
          {drivers.map(([name, total]) => (
            <button
              key={name}
              aria-pressed={focus === name}
              style={{ '--s': total / (drivers[0][1] || 1) }}
              onClick={() => setFocus(focus === name ? null : name)}
            >
              <span>{name}</span>
            </button>
          ))}
        </section>
      )}

      <div className="ex-controls">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isRecords ? 'Search row, feature or value' : 'Search patterns'}
          aria-label="Search"
        />
        {isRecords && (
          <>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort records">
              <option value="original">Original order</option>
              <option value="effect">Largest effect</option>
              <option value="row">Row number</option>
            </select>
            <button className="ex-ghost" onClick={toggleAll} disabled={!list.length}>
              {allOpen ? 'Collapse all' : 'Expand all'}
            </button>
            <button className="ex-ghost" onClick={download} disabled={!list.length}>Download CSV</button>
          </>
        )}
      </div>

      {isRecords ? (
        <ul className="ex-list" key={tab}>
          {list.map((r, i) => (
            <Record
              key={r.row}
              record={r}
              kind={tab}
              index={i}
              maxScore={maxScore}
              focus={focus}
              open={open.has(keyOf(r))}
              onToggle={() => toggle(keyOf(r))}
              onCopy={copy}
            />
          ))}
        </ul>
      ) : (
        <ol className="ex-patterns">
          {patterns.map((p, i) => (
            <li key={p.title} style={{ '--i': i }}>
              <b>{p.title}</b>
              <p>{p.why}</p>
            </li>
          ))}
        </ol>
      )}

      {(isRecords ? list : patterns).length === 0 && (
        <p className="ex-none">Nothing to show. Clear the search or filter to see more.</p>
      )}

      <div className="ex-live" role="status">
        {toast.text && <span className="ex-toast" key={toast.id}>{toast.text}</span>}
      </div>
    </div>
  )
}