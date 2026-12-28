import type { Mini, MiniFields } from './types'

async function request<T>(path: string, method = 'GET', body?: MiniFields): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  })
  if (response.status === 204) return undefined as T
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

export const listMinis = () => request<Mini[]>('/minis')
export const createMini = (input: MiniFields) => request<Mini>('/minis', 'POST', input)
export const updateMini = (id: string, input: MiniFields) =>
  request<Mini>(`/minis/${id}`, 'PUT', input)
export const deleteMini = (id: string) => request<void>(`/minis/${id}`, 'DELETE')
export const findMmfImages = (link: string) =>
  request<string[]>(`/mmf-images?link=${encodeURIComponent(link)}`)
