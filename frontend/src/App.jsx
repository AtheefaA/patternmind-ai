import { useState } from 'react'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import Dashboard from './pages/Dashboard'

export default function App() {
  const [page, setPage] = useState(sessionStorage.getItem('token') ? 'dashboard' : 'login')

  function logout() {
    sessionStorage.clear()
    setPage('login')
  }

  if (page === 'dashboard') return <Dashboard onLogout={logout} />
  if (page === 'register')
    return <RegisterPage onDone={() => setPage('dashboard')} onLogin={() => setPage('login')} />
  return <LoginPage onDone={() => setPage('dashboard')} onRegister={() => setPage('register')} />
}