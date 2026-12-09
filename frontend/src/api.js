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
const json = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export async function auth(mode, body) {
  const data = await call(`/auth/${mode}`, json(body))
  sessionStorage.setItem('token', data.token)
}
export const listDatasets = () => call('/datasets')
export function upload(file) {
  const form = new FormData()
  form.append('file', file)
  return call('/datasets', { method: 'POST', body: form })
}
export const getAnalysis = (id) => call(`/datasets/${id}/analysis`)