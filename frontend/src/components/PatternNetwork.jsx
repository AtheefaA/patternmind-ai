const NODES = [[60,80],[210,40],[330,150],[150,200],[80,340],[260,320],[420,60],[520,210],[400,300],[560,380],[300,440],[130,460]]
const LINKS = [[0,1],[1,2],[2,3],[3,0],[3,4],[3,5],[2,6],[6,7],[7,8],[8,5],[8,9],[5,10],[10,11],[11,4]]

export default function PatternNetwork() {
  return (
    <svg className="lg-network" viewBox="0 0 600 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {LINKS.map(([a, b], i) => (
        <line key={i} pathLength="1" style={{ animationDelay: `${i * 0.18}s` }}
          x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} />
      ))}
      {NODES.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="5" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
    </svg>
  )
}