import { useEffect, useState } from 'react'

function CountUp({ to }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let frame
    const start = performance.now()
    const tick = (now) => {
      const p = Math.min(Math.max((now - start) / 900, 0), 1)
      setN(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return n.toLocaleString('en-IN')
}

export default function SummaryCards({ data, total }) {
  const cards = [
    ['Datasets', total],
    ['Rows', data.summary.Rows],
    ['Missing values', data.summary['Missing values']],
    ['Duplicates', data.summary.Duplicates],
    ['Patterns found', data.insights.length],
    ['Anomalies listed', data.anomalies.length],
  ]
  return (
    <div className="db-cards">
      {cards.map(([label, value]) => (
        <div className="db-card" key={label}>
          <strong><CountUp to={value} /></strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}