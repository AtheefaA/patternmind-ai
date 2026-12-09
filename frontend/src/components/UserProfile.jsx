import { useCallback, useEffect, useRef, useState } from 'react'
import { getMe } from '../services/api'
import '../styles/userprofile.css'

/* Still exported: ProfilePage imports this. */
export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

/* ---------- helpers ---------- */

const hueOf = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? ['Good morning', '☀️'] : h < 18 ? ['Good afternoon', '🌤️'] : ['Good evening', '🌙']
}

const ago = (t, now) => {
  const s = Math.max(0, Math.floor((now - t) / 1000))
  if (s < 10) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  return m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`
}

const readTheme = () => {
  try { return localStorage.getItem('pm-theme') || 'light' } catch { return 'light' }
}

const ROLE_EMOJI = { Student: '🎓', 'Data analyst': '📊', Researcher: '🔬', 'Business user': '💼' }

// [datasets needed, emoji, title]
const LEVELS = [[0, '🌱', 'Newcomer'], [1, '📊', 'Explorer'], [5, '🚀', 'Builder'], [10, '🏆', 'Champion'], [25, '👑', 'Legend']]
const levelOf = (n) => LEVELS.reduce((idx, [min], k) => (n >= min ? k : idx), 0)

function useCountUp(target = 0, ms = 900) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(target)
    let raf, start
    const step = (t) => {
      start ??= t
      const p = Math.min((t - start) / ms, 1)
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return n
}

/* ---------- popover ---------- */

function Pop({ user, status, onOpen, onLogout, close, refresh, spin, synced, now, kbd }) {
  const ref = useRef(null)
  const [copied, setCopied] = useState('')
  const [confirm, setConfirm] = useState(false)
  const count = user?.datasetCount || 0
  const shown = useCountUp(count)

  useEffect(() => {
    if (kbd) ref.current?.querySelector('[role="menuitem"]')?.focus()
  }, [kbd])
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(''), 1700)
    return () => clearTimeout(t)
  }, [copied])
  useEffect(() => {
    if (!confirm) return
    const t = setTimeout(() => setConfirm(false), 3000)
    return () => clearTimeout(t)
  }, [confirm])

  const copy = async (key, text) => {
    try { await navigator.clipboard.writeText(text); setCopied(key) } catch { setCopied('fail') }
  }

  const onKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = [...ref.current.querySelectorAll('[role="menuitem"]:not(:disabled)')]
    const i = items.indexOf(document.activeElement)
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length
    items[next]?.focus()
  }

  if (!user) {
    return (
      <div className="up-pop" ref={ref} role="menu" aria-label="Profile menu">
        {status === 'error' ? (
          <div className="up-error">
            <span>⚠️</span>
            <p>We couldn't load your profile.</p>
            <button role="menuitem" className="up-btn" onClick={refresh}>🔄 Try again</button>
          </div>
        ) : (
          <div className="up-loadbox"><i /><i /><i /></div>
        )}
      </div>
    )
  }

  const memberId = `PM-${String(user.id).padStart(4, '0')}`
  const fields = [['name', user.name], ['email', user.email], ['college or organisation', user.organisation], ['role', user.occupation]]
  const pct = Math.round((fields.filter(([, v]) => v).length / fields.length) * 100)
  const missing = fields.find(([, v]) => !v)?.[0]
  const li = levelOf(count)
  const next = LEVELS[li + 1]
  const progress = next ? (count - LEVELS[li][0]) / (next[0] - LEVELS[li][0]) : 1
  const hue = hueOf(user.name)

  return (
    <div className="up-pop" ref={ref} role="menu" aria-label="Profile menu" onKeyDown={onKey}>
      <div className="up-cover" aria-hidden="true">
        {['✨', '⭐', '💫', '✨', '⭐'].map((s, i) => (
          <i key={i} className="up-spark" style={{ '--x': `${12 + i * 19}%`, '--t': `${i * 0.9}s` }}>{s}</i>
        ))}
      </div>

      <div className="up-id">
        <span className="up-avatar lg" style={{ '--h': hue }}>
          <span className="up-initials">{initials(user.name)}</span>
          <i className="up-dot ok" />
        </span>
        <h4>Hey, {user.name.split(' ')[0]} <span className="up-wave">👋</span></h4>
        <p>{ROLE_EMOJI[user.occupation] || '🧭'} {user.occupation || 'Role not added'}</p>
        <small>{user.email}</small>
        <span className="up-level">{LEVELS[li][1]} {LEVELS[li][2]}</span>
      </div>

      <div className="up-stats">
        <div style={{ '--d': '0ms' }}><b>{shown}</b><small>Datasets</small></div>
        <div style={{ '--d': '80ms' }}><b>{user.lastLogin || 'n/a'}</b><small>Last login</small></div>
        <div style={{ '--d': '160ms' }}><b>{user.joined || 'n/a'}</b><small>Joined</small></div>
      </div>

      <div className="up-next">
        <svg viewBox="0 0 44 44" width="46" height="46" aria-hidden="true">
          <circle cx="22" cy="22" r="18" className="bg" />
          <circle cx="22" cy="22" r="18" className="fg" style={{ '--off': 113.1 * (1 - pct / 100) }} />
        </svg>
        <div>
          <b>Profile {pct}% complete</b>
          <small>{missing ? `Add your ${missing} to finish.` : '🎉 Everything is filled in.'}</small>
        </div>
      </div>

      <div className="up-progress">
        <div className="up-bar"><i style={{ '--w': `${Math.round(progress * 100)}%` }} /></div>
        <small>
          {next
            ? `${next[0] - count} more ${next[0] - count === 1 ? 'dataset' : 'datasets'} to reach ${next[1]} ${next[2]}`
            : '👑 Top level reached'}
        </small>
      </div>

      <div className="up-menu">
        <button role="menuitem" onClick={() => { close(); onOpen?.() }}>
          <span>👤</span>Open full profile<kbd>Alt P</kbd>
        </button>
        <button role="menuitem" onClick={() => copy('id', memberId)}>
          <span>🪪</span>{copied === 'id' ? <em className="up-ok">Copied ✓</em> : `Copy member ID (${memberId})`}
        </button>
        <button role="menuitem" onClick={() => copy('mail', user.email)}>
          <span>✉️</span>{copied === 'mail' ? <em className="up-ok">Copied ✓</em> : 'Copy email'}
        </button>
        {copied === 'fail' && <p className="up-warn">Copy is blocked in this browser. Select the text manually.</p>}
        {onLogout && (
          <button
            role="menuitem"
            className={`out${confirm ? ' sure' : ''}`}
            onClick={() => (confirm ? onLogout() : setConfirm(true))}
          >
            <span>👋</span>{confirm ? 'Click again to confirm' : 'Log out'}
          </button>
        )}
      </div>

      <footer className="up-sync" aria-live="polite">
        <span><i className="up-live" /> Synced {synced ? ago(synced, now) : '...'}</span>
        <button onClick={refresh} aria-label="Refresh profile" className={spin ? 'spin' : ''}>🔄</button>
      </footer>
    </div>
  )
}

/* ---------- header widget ---------- */

export default function UserProfile({ onOpen, onLogout }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ok | error
  const [open, setOpen] = useState(false)
  const [kbd, setKbd] = useState(false)
  const [spin, setSpin] = useState(false)
  const [synced, setSynced] = useState(null)
  const [now, setNow] = useState(Date.now())
  const [theme, setTheme] = useState(readTheme)
  const rootRef = useRef(null)
  const chevRef = useRef(null)

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setStatus('loading')
    setSpin(true)
    try {
      setUser(await getMe())
      setStatus('ok')
      setSynced(Date.now())
    } catch {
      setStatus((s) => (s === 'ok' ? 'ok' : 'error')) // keep showing the last good profile
    }
    setSpin(false)
  }, [])

  useEffect(() => { load() }, [load])

  /* live: refresh when the tab regains focus, tick the "synced" label */
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && load(true)
    document.addEventListener('visibilitychange', onVisible)
    const tick = setInterval(() => setNow(Date.now()), 15000)
    return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(tick) }
  }, [load])

  /* Alt+P opens the full profile */
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey && e.code === 'KeyP') { e.preventDefault(); onOpen?.() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onOpen])

  /* close on outside click or Esc */
  useEffect(() => {
    if (!open) return
    const down = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false) }
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); chevRef.current?.focus() } }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])

  const toggle = (viaKeyboard = false) => {
    setTheme(readTheme())
    setKbd(viaKeyboard)
    setOpen((o) => !o)
    setNow(Date.now())
  }

  const [hello, emoji] = greeting()

  return (
    <div className="up" ref={rootRef} data-theme={theme}>
      <div className={`up-split${open ? ' open' : ''}`}>
        <button className="up-toggle" onClick={onOpen} title="Open profile (Alt+P)">
          <span className="up-avatar" style={{ '--h': hueOf(user?.name) }}>
            <span className="up-initials">{user ? initials(user.name) : '…'}</span>
            <i className={`up-dot ${status}`} />
          </span>
          <span className="up-text">
            {status === 'ok' && user ? (
              <>
                <small>{hello} {emoji}</small>
                <b>{user.name}</b>
              </>
            ) : status === 'loading' ? (
              <i className="up-skel" aria-label="Loading profile" />
            ) : (
              <b>My profile</b>
            )}
          </span>
        </button>
        <button
          ref={chevRef}
          className="up-chev"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Profile menu"
          onClick={() => toggle(false)}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) toggle(true) } }}
        >
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {open && (
        <Pop
          user={user}
          status={status}
          onOpen={onOpen}
          onLogout={onLogout}
          close={() => setOpen(false)}
          refresh={() => load(true)}
          spin={spin}
          synced={synced}
          now={now}
          kbd={kbd}
        />
      )}
    </div>
  )
}