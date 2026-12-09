import { ScatterChart, Scatter, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { score, downloadCsv } from './utils'

const COLORS = ['#3446c4', '#d1367a', '#0f8b72']

export function Insights({ data }) {
  const ranked = [...data.insights].sort((a, b) => score(b) - score(a))
  return (
    <>
      <button onClick={() => downloadCsv('insights.csv', ranked.map((i) => ({ ...i, score: score(i) })))}>Download CSV</button>
      <ol className="insights">
        {ranked.map((i) => (
          <li key={i.title}>
            <b className="score">{score(i)}</b>
            <div>
              <h3>{i.title}</h3>
              <p>{i.why}</p>
              {['significance', 'consistency', 'confidence', 'impact'].map((k) => (
                <label key={k}>{k}<meter min="0" max="1" value={i[k]} />{Math.round(i[k] * 100)}</label>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}

export function Heatmap({ data: { columns, correlation } }) {
  return (
    <div className="scroll"><table>
      <thead><tr><th />{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{correlation.map((row, r) => (
        <tr key={columns[r]}><th>{columns[r]}</th>{row.map((v, c) => (
          <td key={c} style={{ background: `rgba(${v > 0 ? '52,70,196' : '209,54,122'},${Math.abs(v) * 0.6})` }}>{v.toFixed(2)}</td>
        ))}</tr>
      ))}</tbody>
    </table></div>
  )
}

export function Clusters({ data }) {
  return (
    <ResponsiveContainer height={340}>
      <ScatterChart>
        <XAxis type="number" dataKey="x" name="Component 1" />
        <YAxis type="number" dataKey="y" name="Component 2" />
        <Tooltip />
        {[...new Set(data.points.map((p) => p.cluster))].map((k) => (
          <Scatter key={k} data={data.points.filter((p) => p.cluster === k)} fill={COLORS[k % 3]} />
        ))}
      </ScatterChart>
    </ResponsiveContainer>
  )
}

export function Anomalies({ data }) {
  if (!data.anomalies.length) return <p>No anomalies found in this dataset.</p>
  return (
    <>
      <button onClick={() => downloadCsv('anomalies.csv', data.anomalies)}>Download CSV</button>
      <div className="scroll"><table>
        <thead><tr>{Object.keys(data.anomalies[0]).map((k) => <th key={k}>{k}</th>)}</tr></thead>
        <tbody>{data.anomalies.map((a) => <tr key={a.row}>{Object.values(a).map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
      </table></div>
    </>
  )
}

export function Network({ data: { columns, correlation } }) {
  const pos = columns.map((_, i) => {
    const a = (2 * Math.PI * i) / columns.length
    return [200 + 130 * Math.cos(a), 170 + 130 * Math.sin(a)]
  })
  return (
    <>
      <p>Lines join variables with an absolute correlation of 0.3 or more. Correlation does not show cause.</p>
      <svg viewBox="0 0 400 340" className="network" role="img" aria-label="Variable relationship network">
        {correlation.flatMap((row, i) => row.map((v, j) => j > i && Math.abs(v) >= 0.3 && (
          <line key={`${i}-${j}`} x1={pos[i][0]} y1={pos[i][1]} x2={pos[j][0]} y2={pos[j][1]} stroke={v > 0 ? COLORS[0] : COLORS[1]} strokeWidth={Math.abs(v) * 7} />
        )))}
        {columns.map((c, i) => (
          <g key={c}><circle cx={pos[i][0]} cy={pos[i][1]} r="28" /><text x={pos[i][0]} y={pos[i][1] + 4}>{c}</text></g>
        ))}
      </svg>
    </>
  )
}

export function Drivers({ data }) {
  return (
    <>
      <p>Mean absolute SHAP value: how strongly each feature influences predictions.</p>
      <ResponsiveContainer height={300}>
        <BarChart data={data.shap} layout="vertical">
          <XAxis type="number" /><YAxis type="category" dataKey="feature" width={80} /><Tooltip />
          <Bar dataKey="value" fill={COLORS[0]} />
        </BarChart>
      </ResponsiveContainer>
    </>
  )
}
