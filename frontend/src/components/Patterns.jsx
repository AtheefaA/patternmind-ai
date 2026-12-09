import { useMemo, useState } from 'react'
import '../styles/patterns.css'

const PALETTE = ['#3446c4', '#d1367a', '#0f8b72', '#e0952b', '#7a4ad8', '#0a8fbf']
const NEUTRAL = '#8a90b5'
const SORTS = [['strength', 'Strongest first'], ['name', 'Name A–Z']]
const R = 135
const keyOf = (l) => `${l.a}|${l.b}`
const short = (s, n = 14) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
const bandOf = (s) => (s >= 0.6 ? ['Strong', '💪'] : s >= 0.3 ? ['Moderate', '🤝'] : ['Weak', '🌱'])

// silhouette bands follow the common Kaufman & Rousseeuw reading
const silhouetteBand = (s) =>
  s >= 0.71 ? ['Strong structure', '🌟'] : s >= 0.51 ? ['Reasonable structure', '👍'] : s >= 0.26 ? ['Weak structure', '🌫️'] : ['No real structure', '🚧']

// plain-language reading of one relationship (hedged, based on the three scores)
function describe(l) {
  const p = Number(l.pearson), s = Number(l.spearman), d = Number(l.dependence)
  const out = []
  if (Number.isFinite(p) && Math.abs(p) >= 0.2) out.push(p > 0 ? 'They tend to rise together.' : 'When one goes up, the other tends to go down.')
  if (Number.isFinite(p) && Number.isFinite(s) && Math.abs(s) - Math.abs(p) > 0.15) out.push('The link looks curved rather than a straight line.')
  if (Number.isFinite(d) && d >= 0.3 && (!Number.isFinite(p) || Math.abs(p) < 0.2)) out.push('Dependence is high while linear correlation is low, so the link is likely non-linear.')
  out.push('Correlation does not show that one causes the other.')
  return out.join(' ')
}

export default function Patterns({ data }) {
  const found = data.discovery
  const links = found?.links || []
  const communities = found?.communities || []
  const clusters = found?.clusters

  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('All')
  const [min, setMin] = useState(0)
  const [sort, setSort] = useState('strength')
  const [active, setActive] = useState(null) // {type:'node'|'link'|'group', value}
  const [hotCluster, setHotCluster] = useState(null)
  const [note, setNote] = useState('')

  const kinds = useMemo(() => ['All', ...new Set(links.map((l) => l.kind))], [links])
  const groupOf = useMemo(() => {
    const m = new Map()
    communities.forEach((g, i) => g.forEach((v) => m.set(v, i)))
    return m
  }, [communities])

  const visible = useMemo(() => {
    const q = query.toLowerCase()
    const list = links.filter((l) => (kind === 'All' || l.kind === kind) && l.strength >= min && `${l.a} ${l.b}`.toLowerCase().includes(q))
    return sort === 'name' ? list.sort((x, y) => x.a.localeCompare(y.a)) : list.sort((x, y) => y.strength - x.strength)
  }, [links, kind, min, query, sort])

  // variables around a circle, grouped by community so related ones sit together
  const nodes = useMemo(() => {
    const names = [...new Set(visible.flatMap((l) => [l.a, l.b]))]
      .sort((a, b) => (groupOf.get(a) ?? 99) - (groupOf.get(b) ?? 99) || a.localeCompare(b))
    return names.map((name, i) => {
      const ang = (i / names.length) * 2 * Math.PI - Math.PI / 2
      return { name, ang, x: 200 + R * Math.cos(ang), y: 200 + R * Math.sin(ang) }
    })
  }, [visible, groupOf])
  const pos = useMemo(() => new Map(nodes.map((n) => [n.name, n])), [nodes])

  // which nodes and links stay lit for the current highlight
  const lit = useMemo(() => {
    if (!active) return null
    const ns = new Set(), ls = new Set()
    if (active.type === 'node') {
      ns.add(active.value)
      visible.forEach((l) => { if (l.a === active.value || l.b === active.value) { ns.add(l.a); ns.add(l.b); ls.add(keyOf(l)) } })
    } else if (active.type === 'link') {
      const l = visible.find((x) => keyOf(x) === active.value)
      if (l) { ns.add(l.a); ns.add(l.b); ls.add(keyOf(l)) }
    } else {
      const g = new Set(communities[active.value] || [])
      g.forEach((v) => ns.add(v))
      visible.forEach((l) => { if (g.has(l.a) && g.has(l.b)) ls.add(keyOf(l)) })
    }
    return { ns, ls }
  }, [active, visible, communities])

  if (!found) return <p className="pt-empty">📭 Upload this dataset again to run pattern discovery.</p>

  const toggle = (type, value) => setActive((a) => (a?.type === type && a.value === value ? null : { type, value }))
  const strongest = [...links].sort((a, b) => b.strength - a.strength)[0]
  const totalRows = clusters ? clusters.groups.reduce((t, g) => t + g.size, 0) || 1 : 1
  const flash = (t) => { setNote(t); setTimeout(() => setNote(''), 2600) }

  const copyFindings = async () => {
    const lines = [
      `Strongest relationships:`, ...[...links].sort((a, b) => b.strength - a.strength).slice(0, 5).map((l) => `- ${l.a} and ${l.b} (${l.kind}, strength ${l.strength})`),
      `Connected groups: ${communities.length}`, ...communities.map((g, i) => `- Group ${i + 1}: ${g.join(', ')}`),
      clusters ? `Clusters: ${clusters.k}, silhouette ${clusters.silhouette}, stability ${clusters.stability}` : 'Clusters: not enough distinct rows',
    ]
    try { await navigator.clipboard.writeText(lines.join('\n')); flash('📋 Findings copied') }
    catch { flash('Copy failed. Select the text and copy it manually.') }
  }

  const exportCsv = () => {
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`
    const csv = ['a,b,kind,strength,pearson,spearman,dependence', ...links.map((l) => [q(l.a), q(l.b), q(l.kind), l.strength, l.pearson, l.spearman, l.dependence].join(','))].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'relationships.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    flash('⬇️ CSV downloaded')
  }

  return (
    <div className="pt">
      <p className="pt-summary" aria-label="Discovery summary">
        <span style={{ '--d': '0ms' }}><em>🔗</em><b>{links.length}</b>relationships</span>
        <span style={{ '--d': '80ms' }}><em>🏅</em><b>{strongest ? `${short(strongest.a, 10)} + ${short(strongest.b, 10)}` : 'None'}</b>strongest pair</span>
        <span style={{ '--d': '160ms' }}><em>🫧</em><b>{communities.length}</b>variable groups</span>
        <span style={{ '--d': '240ms' }}><em>🧩</em><b>{clusters ? clusters.k : 'n/a'}</b>clusters</span>
      </p>

      <h3>🔗 Relationships</h3>
      {!links.length ? (
        <p className="pt-empty">🌫️ No relationship reached the strength threshold.</p>
      ) : (
        <div className="pt-rel">
          <aside className="pt-web">
            <svg viewBox="-70 -10 540 420" role="img" aria-label="Web of relationships between variables" onClick={() => setActive(null)}>
              <g className="pt-edges">
                {visible.map((l, i) => {
                  const a = pos.get(l.a), b = pos.get(l.b)
                  if (!a || !b) return null
                  const on = !lit || lit.ls.has(keyOf(l))
                  return (
                    <path key={keyOf(l)} d={`M${a.x} ${a.y} Q200 200 ${b.x} ${b.y}`} pathLength="1"
                      className={`pt-edge${on ? '' : ' dim'}`}
                      style={{ strokeWidth: 1 + l.strength * 5, '--i': i }} />
                  )
                })}
              </g>
              {nodes.map((n, i) => {
                const on = !lit || lit.ns.has(n.name)
                const g = groupOf.get(n.name)
                const c = Math.cos(n.ang), s = Math.sin(n.ang)
                return (
                  <g key={n.name} className={`pt-node${on ? '' : ' dim'}${active?.value === n.name ? ' sel' : ''}`} style={{ '--i': i }}
                    tabIndex="0" role="button" aria-label={`Highlight ${n.name}`}
                    onClick={(e) => { e.stopPropagation(); toggle('node', n.name) }}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle('node', n.name))}>
                    <circle cx={n.x} cy={n.y} r="8" fill={g != null ? PALETTE[g % PALETTE.length] : NEUTRAL} />
                    <text x={n.x + c * 15} y={n.y + s * 15 + 4} textAnchor={c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle'}>{short(n.name)}<title>{n.name}</title></text>
                  </g>
                )
              })}
            </svg>
            <p className="pt-legend">Line thickness shows strength. Colours show connected groups. Click a variable to see what it links to.</p>
            {active && <button className="pt-clear" onClick={() => setActive(null)}>✖ Clear highlight</button>}
          </aside>

          <div>
            <div className="pt-controls">
              <input type="search" placeholder="🔎 Search variables" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search variables" />
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort relationships">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
            <div className="pt-chips" role="group" aria-label="Filter by relationship type">
              {kinds.map((k) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{k === 'All' ? '✨ All' : k}</button>)}
            </div>
            <label className="pt-slider">Minimum strength: <b>{min.toFixed(2)}</b>
              <input type="range" min="0" max="1" step="0.05" value={min} onChange={(e) => setMin(Number(e.target.value))} />
            </label>

            {!visible.length ? <p className="pt-empty">🙈 No relationships match these filters.</p> : (
              <div className="pt-grid">
                {visible.map((l, i) => {
                  const [band, emoji] = bandOf(l.strength)
                  const k = keyOf(l)
                  return (
                    <article className={`pt-card${active?.value === k ? ' sel' : ''}${lit && !lit.ls.has(k) ? ' dim' : ''}`} key={k} style={{ '--i': i, '--s': l.strength }}>
                      <button className="pt-card-btn" aria-pressed={active?.value === k} onClick={() => toggle('link', k)}>
                        <b>{l.a} and {l.b}</b>
                        <span className="pt-kind">{l.kind}</span>
                        <span className="pt-gauge" role="meter" aria-valuemin="0" aria-valuemax="1" aria-valuenow={l.strength} aria-label={`Strength ${l.strength}`}>
                          <i /><u style={{ left: '30%' }} /><u style={{ left: '60%' }} />
                        </span>
                        <span className="pt-band">{emoji} {band} · {Number(l.strength).toFixed(2)}</span>
                      </button>
                      <div className="pt-scores">
                        <span title="Straight-line relationship">Pearson <b>{l.pearson}</b></span>
                        <span title="Rank-based relationship; catches curves that keep going one way">Spearman <b>{l.spearman}</b></span>
                        <span title="Any kind of dependence, including non-linear">Dependence <b>{l.dependence}</b></span>
                      </div>
                      <small>{describe(l)}</small>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <h3>🫧 Connected variable groups</h3>
      {!communities.length ? <p className="pt-empty">🏝️ No connected groups found.</p> : (
        <div className="pt-groups">
          {communities.map((group, i) => (
            <button key={i} className={`pt-group${active?.type === 'group' && active.value === i ? ' sel' : ''}`} style={{ '--c': PALETTE[i % PALETTE.length], '--i': i }}
              aria-pressed={active?.type === 'group' && active.value === i} onClick={() => toggle('group', i)}>
              <em>{group.length}</em>{group.join(', ')}
            </button>
          ))}
        </div>
      )}

      <h3>🧩 Clusters</h3>
      {!clusters ? <p className="pt-empty">🧊 Not enough distinct rows to cluster.</p> : (
        <>
          <div className="pt-quality">
            {[['Silhouette', clusters.silhouette, silhouetteBand(clusters.silhouette)], ['Stability', clusters.stability, null]].map(([label, v, band]) => (
              <div key={label} className="pt-qcard">
                <span>{label}</span>
                <b>{v}</b>
                <div className="pt-gauge big" style={{ '--s': Math.max(0, Math.min(1, Number(v))) }}><i /></div>
                <small>{band ? `${band[1]} ${band[0]}` : 'How consistent the groups are across repeated runs'}</small>
              </div>
            ))}
          </div>
          {clusters.silhouette < 0.25 && <p className="pt-warn">⚠️ Separation is weak, so treat these groups with caution.</p>}

          <div className="pt-split" aria-label="Share of rows in each cluster">
            {clusters.groups.map((g, i) => (
              <button key={i} className={hotCluster === i ? 'on' : ''} style={{ flexGrow: g.size, '--c': PALETTE[i % PALETTE.length] }}
                onMouseEnter={() => setHotCluster(i)} onMouseLeave={() => setHotCluster(null)} onFocus={() => setHotCluster(i)} onBlur={() => setHotCluster(null)}
                aria-label={`Cluster ${i + 1}: ${g.size} rows`}><span>{Math.round((g.size / totalRows) * 100)}%</span></button>
            ))}
          </div>

          <div className="pt-grid">
            {clusters.groups.map((g, i) => (
              <article key={i} className={`pt-card cluster${hotCluster === i ? ' sel' : ''}`} style={{ '--i': i, '--c': PALETTE[i % PALETTE.length] }}
                onMouseEnter={() => setHotCluster(i)} onMouseLeave={() => setHotCluster(null)}>
                <b><i className="pt-dot" />Cluster {i + 1}: {g.size.toLocaleString()} rows</b>
                <small>{((g.size / totalRows) * 100).toFixed(1)}% of all rows</small>
                <div className="pt-traits">{g.traits.map((t) => <span key={t}>{t}</span>)}</div>
              </article>
            ))}
          </div>
        </>
      )}

      <footer className="pt-tools">
        <button onClick={copyFindings}>📋 Copy findings</button>
        <button onClick={exportCsv} disabled={!links.length}>⬇️ Export relationships as CSV</button>
        <span role="status">{note}</span>
      </footer>
    </div>
  )
}
