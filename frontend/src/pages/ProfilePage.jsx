import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getMe, updateMe, changePassword } from '../services/api'
import { initials } from '../components/UserProfile'

import '../styles/ProfilePage.css'

/* ---------- constants ---------- */

const ROLES = ['Student', 'Data analyst', 'Researcher', 'Business user']
const ROLE_EMOJI = { Student: '🎓', 'Data analyst': '📊', Researcher: '🔬', 'Business user': '💼' }
const TABS = [['Details', '👤'], ['Security', '🔐'], ['Activity', '🕘']]
const MILESTONES = [['🌱', 'First dataset', 1], ['📊', '5 datasets', 5], ['🚀', '10 datasets', 10], ['🏆', '25 datasets', 25]]
const LEVELS = [[0, '🌱', 'Newcomer'], [1, '📊', 'Explorer'], [5, '🚀', 'Builder'], [10, '🏆', 'Champion'], [25, '👑', 'Legend']]
const ACCENTS = [['indigo', 'Indigo'], ['ocean', 'Ocean'], ['sunset', 'Sunset'], ['forest', 'Forest']]
const STRENGTH = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong']
const RULES = [
  ['At least 8 characters', (p) => p.length >= 8],
  ['Upper and lower case letters', (p) => /[a-z]/.test(p) && /[A-Z]/.test(p)],
  ['A number', (p) => /\d/.test(p)],
  ['A symbol', (p) => /[^A-Za-z0-9]/.test(p)],
  ['12 or more characters', (p) => p.length >= 12],
]
const CONFETTI_COLORS = ['#3446c4', '#d1367a', '#5ee6c5', '#f2a900', '#ffffff']

/* ---------- helpers ---------- */

const ls = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem(k, v) } catch { /* storage unavailable */ } },
}

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning ☀️' : h < 18 ? 'Good afternoon 🌤️' : 'Good evening 🌙'
}

// 0-4 score for the password meter
const strengthOf = (pw) =>
  [pw.length >= 8, pw.length >= 12, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)]
    .filter(Boolean).length

const levelOf = (n) => LEVELS.reduce((idx, [min], k) => (n >= min ? k : idx), 0)

const ago = (t, now) => {
  const s = Math.max(0, Math.floor((now - t) / 1000))
  if (s < 10) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`
}

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`

function genPassword(len = 16) {
  const sets = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*-_?']
  const all = sets.join('')
  const rnd = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n }
  const chars = sets.map((s) => s[rnd(s.length)])
  while (chars.length < len) chars.push(all[rnd(all.length)])
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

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

/* ---------- small components ---------- */

function Confetti({ id }) {
  const bits = useMemo(
    () => Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2 + Math.random() * 0.4
      const d = 90 + Math.random() * 140
      return {
        x: Math.cos(a) * d, y: Math.sin(a) * d - 70, r: Math.random() * 720 - 360,
        c: CONFETTI_COLORS[i % CONFETTI_COLORS.length], s: 6 + Math.random() * 6, t: Math.random() * 140,
      }
    }),
    [id],
  )
  return (
    <div className="pr-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} style={{ '--x': `${b.x}px`, '--y': `${b.y}px`, '--r': `${b.r}deg`, '--c': b.c, '--s': `${b.s}px`, '--t': `${b.t}ms` }} />
      ))}
    </div>
  )
}

function Heat({ items }) {
  const { cells, active, streak } = useMemo(() => {
    const counts = {}
    items.forEach((d) => {
      if (!d.uploadedAt) return
      const k = dayKey(new Date(d.uploadedAt))
      counts[k] = (counts[k] || 0) + 1
    })
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const start = new Date(today)
    start.setDate(today.getDate() - (11 * 7 + today.getDay())) // 12 weeks, columns start on Sunday
    const cells = Array.from({ length: 84 }, (_, i) => {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return { key: dayKey(d), d, n: counts[dayKey(d)] || 0, future: d > today }
    })
    let streak = 0
    const cur = new Date(today)
    if (!counts[dayKey(cur)]) cur.setDate(cur.getDate() - 1)
    while (counts[dayKey(cur)]) { streak++; cur.setDate(cur.getDate() - 1) }
    return { cells, active: cells.filter((c) => c.n).length, streak }
  }, [items])

  return (
    <div className="pr-heat">
      <div className="pr-heat-grid" role="img" aria-label={`${active} active days in the last 12 weeks`}>
        {cells.map((c, i) => (
          <i
            key={c.key}
            className={c.future ? 'f' : `l${Math.min(c.n, 3)}`}
            style={{ '--d': `${Math.floor(i / 7) * 35}ms` }}
            title={c.future ? '' : `${c.d.toLocaleDateString()}: ${c.n} ${c.n === 1 ? 'upload' : 'uploads'}`}
          />
        ))}
      </div>
      <p><b>{active}</b> active {active === 1 ? 'day' : 'days'} in 12 weeks · 🔥 {streak}-day streak</p>
    </div>
  )
}

/* ---------- page ---------- */

export default function ProfilePage({ onBack, onLogout }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ok | error
  const [errMsg, setErrMsg] = useState('')
  const [tab, setTab] = useState('Details')
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [vals, setVals] = useState(null)
  const [pw, setPw] = useState('')
  const [conf, setConf] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [caps, setCaps] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('new')
  const [theme, setTheme] = useState(() => ls.get('pm-theme', 'light'))
  const [accent, setAccent] = useState(() => ls.get('pm-accent', 'indigo'))
  const [avatar, setAvatar] = useState(null)
  const [burst, setBurst] = useState(0)
  const [leave, setLeave] = useState(null) // null | 'back' | 'logout'
  const [synced, setSynced] = useState(null)
  const [now, setNow] = useState(Date.now())
  const formRef = useRef(null)

  const notify = useCallback((type, text) => setToast({ type, text, id: Date.now() }), [])

  const load = useCallback(async (quiet = false) => {
    try {
      setUser(await getMe())
      setStatus('ok')
      setSynced(Date.now())
    } catch (e) {
      if (!quiet) { setStatus('error'); setErrMsg(e.message || 'We could not load your profile.') }
    }
  }, [])

  const retry = () => { setStatus('loading'); load() }

  useEffect(() => { load() }, [load])

  // live: refresh when the tab regains focus, tick the relative times
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && load(true)
    document.addEventListener('visibilitychange', onVisible)
    const tick = setInterval(() => setNow(Date.now()), 15000)
    return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(tick) }
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (!burst) return
    const t = setTimeout(() => setBurst(0), 1800)
    return () => clearTimeout(t)
  }, [burst])

  useEffect(() => {
    if (user?.id != null) setAvatar(ls.get(`pm-avatar-${user.id}`, null))
  }, [user?.id])

  // warn before closing the tab with unsaved edits
  useEffect(() => {
    if (!dirty) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // shortcuts: Ctrl/Cmd+S saves details, Alt+1..3 switches tabs, Esc dismisses the toast
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && tab === 'Details') {
        e.preventDefault()
        formRef.current?.requestSubmit()
      } else if (e.altKey && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
        e.preventDefault()
        setTab(TABS[Number(e.code.slice(5)) - 1][0])
        setToast(null)
      } else if (e.key === 'Escape') {
        setToast(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tab])

  const datasets = useCountUp(user?.datasetCount || 0)

  const recent = useMemo(() => {
    const q = query.toLowerCase()
    const time = (d) => new Date(d.uploadedAt || 0).getTime()
    return (user?.recent || [])
      .filter((d) => d.name.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'new' ? time(b) - time(a) : time(a) - time(b)))
  }, [user, query, sort])

  /* ----- actions ----- */

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    ls.set('pm-theme', next)
  }

  const pickAccent = (key) => { setAccent(key); ls.set('pm-accent', key) }

  async function save(e, action) {
    e.preventDefault()
    const form = e.currentTarget
    if (action === updateMe && !dirty) return notify('info', 'No changes to save.')
    const body = Object.fromEntries(new FormData(form))
    if (action === changePassword && body.new !== body.confirm) return notify('error', 'New passwords do not match.')
    delete body.confirm
    setBusy(true)
    try {
      const result = await action(body)
      notify('ok', result?.message || 'Saved')
      setBurst(Date.now())
      if (action === changePassword) { form.reset(); setPw(''); setConf(''); setShowPw(false) }
      else { await load(true); setDirty(false); setVals(null) }
    } catch (err) {
      notify('error', err.message)
    }
    setBusy(false)
  }

  const checkDirty = (e) => {
    const f = new FormData(e.currentTarget)
    setVals({ name: f.get('name') || '', organisation: f.get('organisation') || '' })
    setDirty(['name', 'organisation', 'occupation'].some((k) => (f.get(k) || '') !== (user[k] || (k === 'occupation' ? 'Student' : ''))))
  }

  const discard = () => { formRef.current?.reset(); setDirty(false); setVals(null) }

  const goBack = () => (dirty ? setLeave('back') : onBack?.())
  const goLogout = () => (dirty ? setLeave('logout') : onLogout?.())

  function tilt(e) {
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width - 0.5
    const y = (e.clientY - box.top) / box.height - 0.5
    const el = e.currentTarget
    el.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 16}deg)`
    el.style.setProperty('--mx', `${(x + 0.5) * 100}%`)
    el.style.setProperty('--my', `${(y + 0.5) * 100}%`)
  }

  const copy = async (text, okMsg) => {
    try { await navigator.clipboard.writeText(text); notify('ok', okMsg) }
    catch { notify('error', 'Copy failed. Select the text and copy it manually.') }
  }

  // photo is cropped to a square, shrunk and kept on this device only
  const onPhoto = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return notify('error', 'Please choose an image file.')
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const s = Math.min(img.width, img.height)
      const c = document.createElement('canvas')
      c.width = c.height = 256
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256)
      URL.revokeObjectURL(url)
      const data = c.toDataURL('image/jpeg', 0.85)
      setAvatar(data)
      ls.set(`pm-avatar-${user.id}`, data)
      notify('ok', 'Photo updated on this device 📸')
    }
    img.onerror = () => { URL.revokeObjectURL(url); notify('error', 'That image could not be read.') }
    img.src = url
  }

  const removePhoto = () => {
    setAvatar(null)
    try { localStorage.removeItem(`pm-avatar-${user.id}`) } catch { /* storage unavailable */ }
    notify('ok', 'Photo removed')
  }

  const exportJson = () => {
    const data = {
      memberId: `PM-${String(user.id).padStart(4, '0')}`,
      name: user.name, email: user.email, organisation: user.organisation,
      role: user.occupation, datasets: user.datasetCount || 0,
      lastLogin: user.lastLogin, joined: user.joined,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'my-profile.json'
    a.click()
    URL.revokeObjectURL(url)
    notify('ok', 'Profile downloaded 📥')
  }

  const onTabKey = (e) => {
    const i = TABS.findIndex(([t]) => t === tab)
    if (e.key === 'ArrowRight') setTab(TABS[(i + 1) % TABS.length][0])
    if (e.key === 'ArrowLeft') setTab(TABS[(i + TABS.length - 1) % TABS.length][0])
  }

  /* ----- loading / error ----- */

  if (!user) {
    return (
      <div className="pr-page" data-theme={theme} data-accent={accent}>
        <header className="pr-top">
          <button className="pr-ghost" onClick={onBack}>← Back</button>
        </header>
        {status === 'error' ? (
          <div className="pr-error">
            <span>😵</span>
            <p>{errMsg}</p>
            <button className="pr-btn" onClick={retry}>🔄 Try again</button>
          </div>
        ) : (
          <div className="pr-grid" aria-busy="true" aria-label="Loading profile">
            <div><i className="pr-skel tall" /><i className="pr-skel" /><i className="pr-skel" /></div>
            <div><i className="pr-skel bar" /><i className="pr-skel panel" /></div>
          </div>
        )}
      </div>
    )
  }

  /* ----- derived ----- */

  const checks = [['Full name', user.name], ['Email', user.email], ['College or organisation', user.organisation], ['Role', user.occupation]]
  const complete = Math.round((checks.filter(([, v]) => v).length / checks.length) * 100)
  const memberId = `PM-${String(user.id).padStart(4, '0')}`
  const strength = strengthOf(pw)
  const count = user.datasetCount || 0
  const li = levelOf(count)
  const nextLevel = LEVELS[li + 1]
  const levelPct = nextLevel ? Math.round(((count - LEVELS[li][0]) / (nextLevel[0] - LEVELS[li][0])) * 100) : 100
  const nameLen = (vals?.name ?? user.name ?? '').length
  const orgLen = (vals?.organisation ?? user.organisation ?? '').length
  const mismatch = conf && conf !== pw
  const TOAST_ICON = { ok: '✅', error: '⚠️', info: 'ℹ️' }

  return (
    <div className="pr-page" data-theme={theme} data-accent={accent}>
      <header className="pr-top">
        <button className="pr-ghost" onClick={goBack}>← Back to dashboard</button>
        <div>
          <span className="pr-sync" aria-live="polite"><i /> Synced {synced ? ago(synced, now) : '...'}</span>
          <button className="pr-ghost" onClick={toggleTheme} aria-label="Switch theme">{theme === 'light' ? '🌙 Dark' : '☀️ Light'}</button>
          <button className="pr-ghost pr-out" onClick={goLogout}>👋 Log out</button>
        </div>
      </header>

      {leave && (
        <div className="pr-leave" role="alertdialog" aria-label="Unsaved changes">
          <span>⚠️ You have unsaved changes. Leave without saving?</span>
          <div>
            <button className="pr-ghost" onClick={() => setLeave(null)}>Stay</button>
            <button className="pr-ghost pr-out" onClick={() => (leave === 'back' ? onBack?.() : onLogout?.())}>Leave</button>
          </div>
        </div>
      )}

      <h1 className="pr-hello">{greeting()}, {user.name.split(' ')[0]} <span className="pr-wave">👋</span></h1>

      <div className="pr-grid">
        <div>
          <div className="pr-stage">
            <div className="pr-id" onPointerMove={tilt} onPointerLeave={(e) => (e.currentTarget.style.transform = '')}>
              <span className="pr-bits" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ '--x': `${8 + i * 17}%`, '--t': `${i * 0.8}s` }} />)}
              </span>
              <div className="pr-ring">
                {avatar ? <img src={avatar} alt={`${user.name} profile`} /> : <span>{initials(user.name)}</span>}
                <label className="pr-cam" title="Change photo">
                  📷<input type="file" accept="image/*" onChange={onPhoto} />
                </label>
              </div>
              <h2>{user.name}</h2>
              <p>{ROLE_EMOJI[user.occupation] || '🧭'} {user.occupation || 'Role not added'}</p>
              <p>🏫 {user.organisation}</p>
              <span className="pr-level">{LEVELS[li][1]} {LEVELS[li][2]}</span>
              <div className="pr-idrow">
                <button className="pr-member" onClick={() => copy(memberId, 'Member ID copied 📋')} title="Copy member ID">🪪 {memberId} · copy</button>
                {avatar && <button className="pr-member" onClick={removePhoto}>🗑️ Remove photo</button>}
              </div>
            </div>
          </div>

          <div className="pr-stats">
            <div style={{ '--d': '0ms' }}><span>📁</span><b>{datasets}</b><small>Datasets</small></div>
            <div style={{ '--d': '90ms' }}><span>🔑</span><b>{user.lastLogin || 'n/a'}</b><small>Last login</small></div>
            <div style={{ '--d': '180ms' }}><span>🗓️</span><b>{user.joined || 'n/a'}</b><small>Profile created</small></div>
          </div>

          <div className="pr-card">
            <div className="pr-meter-head"><span>Profile {complete}% complete</span>{complete === 100 && <em>🎉 All set</em>}</div>
            <div className="pr-meterrow">
              <svg viewBox="0 0 44 44" width="64" height="64" aria-hidden="true" className="pr-donut">
                <circle cx="22" cy="22" r="18" className="bg" />
                <circle cx="22" cy="22" r="18" className="fg" style={{ '--off': 113.1 * (1 - complete / 100) }} />
              </svg>
              <ul className="pr-checks">
                {checks.map(([label, v]) => <li key={label} className={v ? 'done' : ''}>{v ? '✅' : '⬜'} {label}</li>)}
              </ul>
            </div>
          </div>

          <div className="pr-card">
            <h3>🏅 Milestones</h3>
            <div className="pr-bar"><i style={{ '--w': `${levelPct}%` }} /></div>
            <p className="pr-hint">
              {nextLevel
                ? `${nextLevel[0] - count} more ${nextLevel[0] - count === 1 ? 'dataset' : 'datasets'} to reach ${nextLevel[1]} ${nextLevel[2]}`
                : '👑 You reached the top level'}
            </p>
            <div className="pr-badges">
              {MILESTONES.map(([emoji, label, need]) => (
                <span key={label} className={count >= need ? 'got' : ''} title={count >= need ? 'Unlocked' : `Upload ${need} datasets to unlock`}>
                  {emoji} {label}
                </span>
              ))}
            </div>
          </div>

          <div className="pr-card">
            <h3>🎨 Appearance</h3>
            <div className="pr-swatches" role="radiogroup" aria-label="Accent colour">
              {ACCENTS.map(([key, label]) => (
                <button
                  key={key} type="button" role="radio" aria-checked={accent === key}
                  className={`sw ${key}${accent === key ? ' on' : ''}`} onClick={() => pickAccent(key)} title={label}
                >
                  <span className="sr">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pr-card pr-tools">
            <h3>🧰 Quick tools</h3>
            <button type="button" onClick={exportJson}>📥 Download my profile</button>
            <button type="button" onClick={() => copy(user.email, 'Email copied ✉️')}>✉️ Copy email</button>
            <button type="button" onClick={() => { load(true); notify('info', 'Refreshing profile…') }}>🔄 Refresh now</button>
          </div>
        </div>

        <section>
          <nav className="pr-tabs" role="tablist" style={{ '--i': TABS.findIndex(([t]) => t === tab) }} onKeyDown={onTabKey}>
            {TABS.map(([t, emoji], i) => (
              <button
                key={t} role="tab" aria-selected={t === tab} tabIndex={t === tab ? 0 : -1}
                className={t === tab ? 'on' : ''} title={`Alt+${i + 1}`}
                onClick={() => { setTab(t); setToast(null) }}
              >
                {emoji} {t}
              </button>
            ))}
          </nav>

          <div className="pr-panel" key={tab}>
            {tab === 'Details' && (
              <form ref={formRef} onSubmit={(e) => save(e, updateMe)} onInput={checkDirty}>
                <label>👤 Full name
                  <input name="name" defaultValue={user.name} maxLength={100} required />
                  <small className="pr-count">{nameLen}/100</small>
                </label>
                <label>✉️ Email<input value={user.email} disabled /></label>
                <label>🏫 College or organisation
                  <input name="organisation" defaultValue={user.organisation} maxLength={150} required />
                  <small className="pr-count">{orgLen}/150</small>
                </label>
                <label>🧭 Role
                  <select name="occupation" defaultValue={user.occupation || 'Student'}>
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_EMOJI[r]} {r}</option>)}
                  </select>
                </label>
                <div className="pr-actions">
                  <button className="pr-btn" disabled={busy || !dirty}>{busy ? 'Saving…' : '💾 Save profile'}</button>
                  <button type="button" className="pr-ghost" onClick={discard} disabled={!dirty || busy}>↩️ Discard</button>
                  {dirty ? <small className="pr-dirty">● Unsaved changes</small> : <small className="pr-hint">Ctrl+S saves</small>}
                </div>
              </form>
            )}

            {tab === 'Security' && (
              <form onSubmit={(e) => save(e, changePassword)}>
                <label>🔑 Current password
                  <input name="current" type={showPw ? 'text' : 'password'} autoComplete="current-password" minLength={8} maxLength={72} required
                    onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))} />
                </label>
                <label>🆕 New password
                  <input name="new" type={showPw ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={72} required
                    value={pw} onChange={(e) => setPw(e.target.value)} onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))} />
                </label>
                <div className="pr-genrow">
                  <button type="button" className="pr-gen" onClick={() => { const g = genPassword(); setPw(g); setConf(g); setShowPw(true) }}>
                    ✨ Generate strong password
                  </button>
                  {pw && <button type="button" className="pr-gen" onClick={() => copy(pw, 'Password copied 📋')}>📋 Copy</button>}
                </div>
                {caps && <p className="pr-caps">⇪ Caps Lock is on</p>}
                {pw && (
                  <div className="pr-strength" data-level={strength}>
                    <div>{[1, 2, 3, 4].map((n) => <i key={n} className={n <= strength ? 'on' : ''} />)}</div>
                    <small>{STRENGTH[strength]}</small>
                    <ul className="pr-rules">
                      {RULES.map(([label, test]) => (
                        <li key={label} className={test(pw) ? 'ok' : ''}>{test(pw) ? '✅' : '⬜'} {label}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <label>✅ Confirm new password
                  <input name="confirm" type={showPw ? 'text' : 'password'} autoComplete="new-password" required
                    value={conf} onChange={(e) => setConf(e.target.value)} onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))} />
                </label>
                {conf && (
                  <p className={`pr-match ${mismatch ? 'bad' : 'good'}`}>
                    {mismatch ? '❌ Passwords do not match yet' : '✅ Passwords match'}
                  </p>
                )}
                <label className="pr-check">
                  <input type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} /> 👁️ Show passwords
                </label>
                <div className="pr-actions">
                  <button className="pr-btn" disabled={busy || !pw || mismatch}>{busy ? 'Updating…' : '🔐 Change password'}</button>
                </div>
              </form>
            )}

            {tab === 'Activity' && (
              <>
                <Heat items={user.recent || []} />
                <div className="pr-filter">
                  <input className="pr-search" placeholder="🔎 Search your datasets" value={query} onChange={(e) => setQuery(e.target.value)} />
                  <div className="pr-seg" role="group" aria-label="Sort order">
                    <button type="button" className={sort === 'new' ? 'on' : ''} aria-pressed={sort === 'new'} onClick={() => setSort('new')}>Newest</button>
                    <button type="button" className={sort === 'old' ? 'on' : ''} aria-pressed={sort === 'old'} onClick={() => setSort('old')}>Oldest</button>
                  </div>
                </div>
                {recent.length ? (
                  <ol className="pr-timeline">
                    {recent.map((d, i) => (
                      <li key={d.id} style={{ '--d': `${i * 60}ms` }}>
                        <span>📁</span>
                        <div>
                          <b>Uploaded {d.name}</b>
                          {d.uploadedAt && (
                            <small title={new Date(d.uploadedAt).toLocaleString()}>
                              {ago(new Date(d.uploadedAt).getTime(), now)} · {new Date(d.uploadedAt).toLocaleString()}
                            </small>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="pr-empty">{query ? `🙈 No datasets match “${query}”.` : '📭 No datasets yet. Upload one from the dashboard.'}</p>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {burst > 0 && <Confetti id={burst} />}

      {toast && (
        <div key={toast.id} className={`pr-toast ${toast.type}`} role="status">
          {TOAST_ICON[toast.type]} {toast.text}
          <i />
        </div>
      )}
    </div>
  )
}