const CENTRES = [[100, 110], [290, 150], [170, 300]]
const COLORS = ['#3446c4', '#d1367a', '#0f8b72']

const DOTS = Array.from({ length: 45 }, (_, i) => {
  const group = i % 3
  const angle = i * 2.4
  const radius = 8 + (i % 15) * 3.5
  return {
    group,
    start: [20 + ((i * 97) % 360), 20 + ((i * 61) % 360)],
    end: [CENTRES[group][0] + radius * Math.cos(angle), CENTRES[group][1] + radius * Math.sin(angle)],
  }
})

export default function ClusterDots({ progress }) {
  return (
    <svg className="rg-dots" viewBox="0 0 400 400" aria-hidden="true">
      {DOTS.map((d, i) => {
        const x = d.start[0] + (d.end[0] - d.start[0]) * progress
        const y = d.start[1] + (d.end[1] - d.start[1]) * progress
        return (
          <circle key={i} r="7" fill={progress ? COLORS[d.group] : '#9aa0bd'}
            style={{ transform: `translate(${x}px, ${y}px)`, transitionDelay: `${i * 12}ms` }} />
        )
      })}
    </svg>
  )
}