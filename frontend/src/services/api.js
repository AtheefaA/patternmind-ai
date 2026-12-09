const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function call(path, options = {}) {
  const token = sessionStorage.getItem('token')
  const res = await fetch(BASE + path, {
    ...options,
    headers: { ...options.headers, ...(token && { Authorization: `Bearer ${token}` }) },
  })
  if (!res.ok) {
    const { detail } = await res.json().catch(() => ({}))
    if (res.status === 401 && !path.startsWith('/auth/')) {
      sessionStorage.clear()
      location.reload()
    }
    throw new Error(typeof detail === 'string' ? detail : 'Check the details you entered and try again.')
  }
  return res.json()
}

export async function auth(mode, body) {
  const data = await call(`/auth/${mode}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  sessionStorage.setItem('token', data.token)
}

export const listDatasets = () => call('/datasets')
export const getAnalysis = (id) => call(`/datasets/${id}/analysis`)

export function upload(file) {
  const form = new FormData()
  form.append('file', file)
  return call('/datasets', { method: 'POST', body: form })
}
export async function downloadReport(id) {
  const res = await fetch(`${BASE}/datasets/${id}/report`, {
    headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` },
  })
  if (!res.ok) throw new Error('Could not create the report. Try logging in again.')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(await res.blob())
  link.download = 'patternmind-report.pdf'
  link.click()
  URL.revokeObjectURL(link.href)
}
export const getMe = () => call('/auth/me')

const put = (path, body) =>
  call(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const updateMe = (body) => put('/auth/me', body)
export const changePassword = (body) => put('/auth/password', body)