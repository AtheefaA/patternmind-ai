import { useState } from 'react'
import { auth } from '../services/api'
import PatternNetwork from '../components/PatternNetwork'
import '../styles/login.css'

export default function LoginPage({ onDone, onRegister }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await auth('login', Object.fromEntries(new FormData(e.target)))
      onDone()
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Cannot reach the server. Start the backend.' : err.message)
      setBusy(false)
    }
  }

  return (
    <div className="lg-page">
      <PatternNetwork />
      <form className="lg-card" onSubmit={submit}>
        <h1>PatternMind AI</h1>
        <p>Welcome back. Log in to see your discoveries.</p>
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" minLength={8} required /></label>
        {error && <p role="alert">{error}</p>}
        <button className="lg-main" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <button type="button" className="lg-link" onClick={onRegister}>Create an account</button>
      </form>
    </div>
  )
}