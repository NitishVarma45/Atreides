export interface Segment { start_s: number; end_s: number; probability: number }
export interface Prediction {
  violent: boolean
  max_probability: number
  threshold: number
  segments: Segment[]
  seconds?: number
  filename?: string
  device?: string
  mock?: boolean
}
export interface Health {
  ready: boolean
  loading: boolean
  error: string | null
  device: string | null
  threshold: number | null
  checkpoint: string | null
  mock: boolean
}

// Served by server.py on the same origin; `npm run dev` proxies /api to localhost:8000.
const BASE = location.protocol.startsWith('http') ? '' : 'http://localhost:8000'

export async function getHealth(): Promise<Health> {
  const r = await fetch(BASE + '/api/health', { cache: 'no-store' })
  return r.json()
}

export async function predict(file: File): Promise<Prediction> {
  const r = await fetch(BASE + '/api/predict', {
    method: 'POST',
    headers: { 'X-Filename': file.name, 'Content-Type': 'application/octet-stream' },
    body: file,
  })
  const data = await r.json()
  if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`)
  return data
}

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
