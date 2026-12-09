export default function RecentDatasets({ datasets, current, onSelect }) {
  return (
    <section className="db-panel">
      <h3>Recent datasets</h3>
      {datasets.slice(0, 5).map((d) => (
        <button key={d.id} className={`db-row ${d.id === current.id ? 'active' : ''}`} onClick={() => onSelect(d)}>
          <span>{d.name}</span>
          <small>{d.uploaded}</small>
        </button>
      ))}
    </section>
  )
}