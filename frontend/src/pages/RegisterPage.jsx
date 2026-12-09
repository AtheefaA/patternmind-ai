import { useState } from 'react'
import { auth } from '../services/api'
import ClusterDots from '../components/ClusterDots'
import '../styles/register.css'

const TITLES = ['Tell us about you', 'Your work', 'Secure your account']
const ROLES = ['Student', 'Data analyst', 'Researcher', 'Business user']

export default function RegisterPage({ onDone, onLogin }) {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({ name: '', email: '', organisation: '', occupation: 'Student', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const field = (name) => ({ name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (step < 2) return setStep(step + 1)
    const { confirm, ...body } = form
    if (confirm !== body.password) return setError('Passwords do not match.')
    setBusy(true)
    try {
      await auth('register', body)
      onDone()
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Cannot reach the server. Start the backend.' : err.message)
      setBusy(false)
    }
  }

  return (
    <div className="rg-page">
      <div className="rg-visual">
        <h1>Turn scattered data into patterns</h1>
        <ClusterDots progress={step / 2} />
      </div>
      <form className="rg-form" onSubmit={submit}>
        <progress max="3" value={step + 1} />
        <small>Step {step + 1} of 3</small>
        <div className="rg-step" key={step}>
          <h2>{TITLES[step]}</h2>
          {step === 0 && (
            <>
              <label>Full name<input {...field('name')} maxLength={100} required autoFocus /></label>
              <label>Email<input {...field('email')} type="email" required /></label>
            </>
          )}
          {step === 1 && (
            <>
              <label>College or organisation<input {...field('organisation')} maxLength={150} required autoFocus /></label>
              <label>I am a
                <select {...field('occupation')}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <label>Password<input {...field('password')} type="password" minLength={8} maxLength={72} required autoFocus /></label>
              <label>Confirm password<input {...field('confirm')} type="password" required /></label>
            </>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="rg-actions">
          {step > 0 && <button type="button" disabled={busy} onClick={() => { setStep(step - 1); setError('') }}>Back</button>}
          <button className="rg-main" disabled={busy}>{step < 2 ? 'Continue' : busy ? 'Creating…' : 'Create account'}</button>
        </div>
        <button type="button" className="rg-link" onClick={onLogin}>I already have an account</button>
      </form>
    </div>
  )
}