import { useState } from 'react'
import { score, COLORS } from '../utils/helpers'

export default function DiscoveryOrbit({ insights }) {
  const [picked, setPicked] = useState(0)
  const top = [...insights].sort((a, b) => score(b) - score(a)).slice(0, 4)

  return (
    <section className="db-panel db-orbit">
      <h3>Discovery orbit</h3>
      {!top.length ? <p>No pattern passed the checks.</p> : (
        <>
          <svg viewBox="0 0 400 400">
            <circle className="core" cx="200" cy="200" r="26" />
            {top.map((item, i) => {
              const r = 60 + i * 38
              return (
                <g key={item.title}>
                  <circle className="ring" cx="200" cy="200" r={r} />
                  <g className="spin" style={{ animationDuration: `${14 + i * 6}s`, animationDelay: `-${i * 5}s` }}>
                    <circle className="planet" cx={200 + r} cy="200" r={picked === i ? 15 : 11}
                      fill={COLORS[i % 3]} tabIndex="0" role="button" aria-label={item.title}
                      onClick={() => setPicked(i)} onFocus={() => setPicked(i)} />
                  </g>
                </g>
              )
            })}
          </svg>
          <p aria-live="polite"><b>{score(top[picked])}/100</b> {top[picked].title}</p>
          <small>Select a dot. Closer to the centre means a higher rank.</small>
        </>
      )}
    </section>
  )
}