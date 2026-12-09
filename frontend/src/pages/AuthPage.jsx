import { useState } from 'react'
import { auth } from '../services/api'
import '../styles/auth.css'

export default function AuthPage({ onDone }) {
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const register = mode === 'register'

  async function submit(e) {
    e.preventDefault()
    setError('')
    const { confirm, ...body } = Object.fromEntries(new FormData(e.target))
    if (register && confirm !== body.password) return setError('Passwords do not match.')
    setBusy(true)
    try {
      await auth(mode, body)
      onDone()
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Cannot reach the server. Start the backend and try again.' : err.message)
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <section>
        <h1>PatternMind AI</h1>
        <p>Discover hidden patterns in your data, ranked by the evidence behind them.</p>
        <ul>
          <li>Upload CSV or Excel files</li>
          <li>Explore clusters, anomalies and relationships</li>
          <li>See what drives each prediction with SHAP</li>
        </ul>
      </section>
      <form className="auth" onSubmit={submit} key={mode}>
        <h2>{register ? 'Create your analyst workspace' : 'Log in to your workspace'}</h2>
        {register && (
          <>
            <label>Full name<input name="name" maxLength={100} required /></label>
            <label>College or organisation<input name="organisation" maxLength={150} required /></label>
            <label>I am a
              <select name="occupation">
                {['Student', 'Data analyst', 'Researcher', 'Business user'].map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          </>
        )}
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" minLength={8} maxLength={72} required /></label>
        {register && <label>Confirm password<input name="confirm" type="password" required /></label>}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}
        </button>
        <button type="button" className="link" onClick={() => { setMode(register ? 'login' : 'register'); setError('') }}>
          {register ? 'I already have an account' : 'Create an account'}
        </button>
      </form>
    </div>
  )
}