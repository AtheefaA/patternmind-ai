import { useMemo, useState } from 'react'
import SummaryCards from './SummaryCards'
import DiscoveryOrbit from './DiscoveryOrbit'
import RecentDatasets from './RecentDatasets'

const VIEWS = [[5, 'Top 5'], [8, 'Top 8'], [0, 'All']]
const RING = 2 * Math.PI * 34
const pct = (n) => `${(n * 100).toFixed(1)}%`

export default function Overview({ data, datasets, current, onSelect }) {
  const [view, setView] = useState(5)
  const [open, setOpen] = useState(null)
  const [note, setNote] = useState('')
  const target = data.summary?.Target

  // rank every feature and turn raw SHAP importance into a share of the total
  const drivers = useMemo(() => {
    const rows = (data.shap || [])
      .map((s) => ({ feature: s.feature, value: Math.abs(Number(s.value)) || 0 }))
      .sort((a, b) => b.value - a.value)
    const total = rows.reduce((t, r) => t + r.value, 0) || 1
    return rows.map((r, i) => ({ ...r, rank: i + 1, share: r.value / total }))
  }, [data.shap])

  const shown = view ? drivers.slice(0, view) : drivers
  const max = Math.max(...drivers.map((d) => d.value), 0.0001)
  const covered = shown.reduce((t, d) => t + d.share, 0)
  const dominant = drivers[0]?.share > 0.4 ? drivers[0] : null

  const flash = (text) => { setNote(text); setTimeout(() => setNote(''), 2600) }

  const copySummary = async () => {
    const lines = shown.map((d) => `${d.rank}. ${d.feature} (${pct(d.share)})`)
    try {
      await navigator.clipboard.writeText(`Top prediction drivers for ${target}\n${lines.join('\n')}`)
      flash('📋 Summary copied')
    } catch { flash('Copy failed. Select the text and copy it manually.') }
  }

  const exportCsv = () => {
    const csv = ['rank,feature,importance,share', ...drivers.map((d) => `${d.rank},"${d.feature.replace(/"/g, '""')}",${d.value},${d.share.toFixed(4)}`)].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'prediction-drivers.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    flash('⬇️ CSV downloaded')
  }

  return (
    <>
      <SummaryCards data={data} total={datasets.length} />

      <div className="db-grid">
        <DiscoveryOrbit insights={data.insights} />

        <section className="db-panel db-drivers" aria-labelledby="db-drivers-title">
          <header className="db-drivers-head">
            <div>
              <h3 id="db-drivers-title">Top prediction drivers</h3>
              <p className="db-target">🎯 Target: <b>{target ?? 'not set'}</b></p>
            </div>
            <div className="db-seg" role="group" aria-label="How many drivers to show">
              {VIEWS.map(([n, label]) => (
                <button key={label} aria-pressed={view === n} onClick={() => { setView(n); setOpen(null) }}>{label}</button>
              ))}
            </div>
          </header>

          {drivers.length === 0 ? (
            <p className="db-empty">📭 No driver data yet. Run an analysis on this dataset to see what drives the prediction.</p>
          ) : (
            <>
              <div className="db-insight">
                <svg viewBox="0 0 80 80" aria-hidden="true">
                  <circle cx="40" cy="40" r="34" className="db-ring-bg" />
                  <circle key={view} cx="40" cy="40" r="34" className="db-ring-fg"
                    style={{ '--c': RING, '--off': RING * (1 - covered) }} />
                  <text x="40" y="45" textAnchor="middle">{Math.round(covered * 100)}%</text>
                </svg>
                <p>
                  {shown.length === drivers.length
                    ? <>All <b>{drivers.length}</b> features together make up the full model.</>
                    : <>The top <b>{shown.length}</b> of {drivers.length} features account for <b>{pct(covered)}</b> of the model’s total importance.</>}
                </p>
              </div>

              {dominant && (
                <p className="db-warn" role="note">
                  ⚠️ <b>{dominant.feature}</b> carries {pct(dominant.share)} of the importance. If it would not be known when you make a real prediction, check for data leakage.
                </p>
              )}

              <ol className="db-list">
                {shown.map((d, i) => {
                  const isOpen = open === d.feature
                  return (
                    <li key={`${view}-${d.feature}`} style={{ '--i': i }}>
                      <button className="db-bar" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : d.feature)}>
                        <em className={`db-rank r${Math.min(d.rank, 4)}`}>{d.rank}</em>
                        <span className="db-name">{d.feature}</span>
                        <span className="db-share">{pct(d.share)}</span>
                        <span className="db-track"><i style={{ width: `${(d.value / max) * 100}%` }} /></span>
                      </button>
                      {isOpen && (
                        <p className="db-detail">
                          <b>{d.feature}</b> ranks #{d.rank} of {drivers.length} for predicting {target}. Raw importance is {d.value.toFixed(4)}.
                          A higher value means the model leans on this feature more. It shows influence, not cause.
                        </p>
                      )}
                    </li>
                  )
                })}
              </ol>

              <footer className="db-tools">
                <button onClick={copySummary}>📋 Copy summary</button>
                <button onClick={exportCsv}>⬇️ Export all as CSV</button>
                <span role="status">{note}</span>
              </footer>
            </>
          )}
        </section>
      </div>

      <RecentDatasets datasets={datasets} current={current} onSelect={onSelect} />
    </>
  )
}