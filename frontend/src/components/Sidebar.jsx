import { useEffect, useRef, useState } from 'react'
import '../styles/Sidebar.css'

// pick an emoji from the tab name; unknown names get a compass
const ICONS = [
  [/overview|home|dashboard/i, '🏠'], [/profil/i, '📋'], [/pattern|discover/i, '🔍'], [/predict|model|forecast/i, '🔮'],
  [/insight|explain|shap/i, '💡'], [/dataset|data|upload/i, '📁'], [/chat|ask|assistant/i, '💬'],
  [/report|export/i, '📄'], [/setting|account/i, '⚙️'],
]
const iconFor = (name) => ICONS.find(([re]) => re.test(name))?.[1] || '🧭'

export default function Sidebar({ tabs, tab, onTab, onLogout }) {
  const navRef = useRef(null)
  const burgerRef = useRef(null)
  const firstRun = useRef(true)
  const touchX = useRef(null)
  const [open, setOpen] = useState(false) // mobile drawer
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('pm-sidebar') === 'collapsed' } catch { return false }
  })
  const [confirming, setConfirming] = useState(false)
  const active = tabs.indexOf(tab)

  const toggleCollapse = () => {
    setCollapsed((c) => {
      try { localStorage.setItem('pm-sidebar', c ? 'open' : 'collapsed') } catch { /* storage unavailable */ }
      return !c
    })
  }

  const pick = (t) => { onTab(t); setOpen(false) }

  // 1-9 jumps to a section (ignored while typing); Escape closes the drawer
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') return setOpen(false)
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable) return
      const n = Number(e.key)
      if (n >= 1 && n <= Math.min(9, tabs.length)) pick(tabs[n - 1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // lock page scroll while the drawer is open
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  // close the drawer if the window grows to desktop size
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 701px)')
    const onChange = (e) => e.matches && setOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // move focus into the drawer when it opens, back to the menu button when it closes
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return }
    if (open) navRef.current?.querySelector('[aria-current], button')?.focus()
    else burgerRef.current?.focus()
  }, [open])

  // arrow keys, Home and End move focus through the menu
  const onNavKeys = (e) => {
    const items = [...navRef.current.querySelectorAll('button')]
    const at = items.indexOf(document.activeElement)
    const go = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key]
    if (go === undefined) return
    e.preventDefault()
    items[(go + items.length) % items.length].focus()
  }

  // swipe left on the drawer to close it
  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX }
  const onTouchEnd = (e) => {
    if (touchX.current !== null && e.changedTouches[0].clientX - touchX.current < -60) setOpen(false)
    touchX.current = null
  }

  // two-step log out so a stray tap doesn't end the session
  const logout = () => {
    if (confirming) return onLogout()
    setConfirming(true)
    setTimeout(() => setConfirming(false), 3500)
  }

  return (
    <>
      {/* mobile top bar (hidden on desktop) */}
      <header className="db-mbar">
        <button ref={burgerRef} className="db-burger" aria-label="Open menu" aria-expanded={open} aria-controls="db-drawer" onClick={() => setOpen((o) => !o)}>
          <span /><span /><span />
        </button>
        <strong className="db-mbar-title">{iconFor(tab)} {tab}</strong>
      </header>
      <div className={`db-scrim${open ? ' show' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <aside id="db-drawer" className={`db-side${collapsed ? ' collapsed' : ''}${open ? ' open' : ''}`} aria-label="Main menu"
        onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="db-brand">
          <svg viewBox="0 0 40 40" className="db-logo" aria-hidden="true">
            <circle cx="20" cy="20" r="15" className="db-logo-ring" />
            <circle cx="20" cy="20" r="5" className="db-logo-core" />
            <g className="db-logo-orbit"><circle cx="35" cy="20" r="3" /></g>
          </svg>
          <h2 className="db-brand-text">PatternMind AI</h2>
          <button className="db-collapse" onClick={toggleCollapse} aria-expanded={!collapsed} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}>
            {collapsed ? '›' : '‹'}
          </button>
          <button className="db-close" onClick={() => setOpen(false)} aria-label="Close menu">✕</button>
        </div>

        <nav ref={navRef} className="db-nav" aria-label="Sections" style={{ '--i': active }} onKeyDown={onNavKeys}>
          <span className="db-ind" aria-hidden="true" data-hidden={active < 0} />
          {tabs.map((t, n) => (
            <button key={t} className="db-nav-btn" style={{ '--n': n }} data-tip={t}
              aria-current={t === tab ? 'page' : undefined} onClick={() => pick(t)}>
              <span className="db-ico" aria-hidden="true">{iconFor(t)}</span>
              <span className="db-lbl">{t}</span>
              {n < 9 && <kbd aria-hidden="true">{n + 1}</kbd>}
            </button>
          ))}
        </nav>

        <p className="db-tip">⌨️ Press 1–{Math.min(9, tabs.length)} to switch sections</p>

        <button className={`db-logout${confirming ? ' confirm' : ''}`} onClick={logout} data-tip="Log out" aria-live="polite">
          <span className="db-ico" aria-hidden="true">{confirming ? '⚠️' : '👋'}</span>
          <span className="db-lbl">{confirming ? 'Tap again to confirm' : 'Log out'}</span>
        </button>
      </aside>
    </>
  )
}