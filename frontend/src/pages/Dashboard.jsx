import { useEffect, useState } from 'react'
import { listDatasets, upload, getAnalysis, downloadReport } from '../services/api'
import Sidebar from '../components/Sidebar'
import Overview from '../components/Overview'
import Insights from '../components/Insights'
import Heatmap from '../components/Heatmap'
import Clusters from '../components/Clusters'
import Anomalies from '../components/Anomalies'
import Network from '../components/Network'
import Drivers from '../components/Drivers'
import DataProfile from '../components/DataProfile'
import Patterns from '../components/Patterns'
import Explain from '../components/Explain'
import UserProfile from '../components/UserProfile'
import ProfilePage from './ProfilePage'
import '../styles/dashboard.css'
import '../styles/overview.css'

const VIEWS = {
  Overview,
  Profile: DataProfile,
  Patterns,
  Insights,
  Correlations: Heatmap,
  Clusters,
  Anomalies,
  Network,
  Drivers,
  'Predictions & Why': Explain,
}

export default function Dashboard({ onLogout }) {
  const [datasets, setDatasets] = useState([])
  const [current, setCurrent] = useState(null)
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('Overview')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [showProfile, setShowProfile] = useState(false)

  useEffect(() => {
    listDatasets()
      .then((d) => {
        setDatasets(d)
        setCurrent(d[0] || null)
      })
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    setData(null)
    setError('')
    let live = true

    if (current) {
      getAnalysis(current.id)
        .then((d) => live && setData(d))
        .catch((e) => live && setError(e.message))
    }

    return () => {
      live = false
    }
  }, [current])

  async function onUpload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return

    setUploading(true)
    setError('')

    try {
      const d = await upload(file)
      setDatasets((list) => [d, ...list])
      setCurrent(d)
      setTab('Overview')
    } catch (err) {
      setError(err.message)
    }

    setUploading(false)
  }

  // Keep this below all the hooks
  if (showProfile) {
    return <ProfilePage onBack={() => setShowProfile(false)} onLogout={onLogout} />
  }

  const View = VIEWS[tab]

  return (
    <div className="db-shell">
      <Sidebar tabs={Object.keys(VIEWS)} tab={tab} onTab={setTab} onLogout={onLogout} />

      <main>
        <header className="db-top">
          <div>
            <h1>{tab}</h1>
            <p>{current ? current.name : 'No dataset selected'}</p>
          </div>

          {current && (
            <button onClick={() => downloadReport(current.id).catch((e) => setError(e.message))}>
              Download PDF
            </button>
          )}

          <label className="db-upload">
            {uploading ? 'Analysing…' : 'Upload dataset'}
            <input type="file" accept=".csv,.xlsx,.xls" onChange={onUpload} disabled={uploading} />
          </label>

          <UserProfile onOpen={() => setShowProfile(true)} />
        </header>

        {error && <p role="alert">{error}</p>}
        {!current && !error && <p>Upload a CSV or Excel file to begin.</p>}
        {current && !data && !error && <p>Loading analysis…</p>}

        {data && (
          <View
            key={`${current.id}-${tab}`}
            data={data}
            datasets={datasets}
            current={current}
            onSelect={setCurrent}
          />
        )}
      </main>
    </div>
  )
}