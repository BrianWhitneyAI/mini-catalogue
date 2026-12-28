import type { MiniFields, Status } from './types'

export const STATUSES: { value: Status; label: string }[] = [
  { value: 'painted', label: 'Painted' },
  { value: 'printed', label: 'Printed' },
  { value: 'stl', label: 'STL owned' },
  { value: 'missing', label: 'Not found' }
]

export const CREATURE_TYPES = [
  'Aberration',
  'Beast',
  'Celestial',
  'Construct',
  'Dragon',
  'Elemental',
  'Fey',
  'Fiend',
  'Giant',
  'Humanoid',
  'Monstrosity',
  'Ooze',
  'Plant',
  'Undead'
]

export const CHALLENGE_RATINGS = [
  0,
  0.125,
  0.25,
  0.5,
  ...Array.from({ length: 30 }, (_, index) => index + 1)
]

export function formatCr(cr: number | null): string {
  if (cr === null) return 'No CR'
  return cr > 0 && cr < 1 ? `CR 1/${1 / cr}` : `CR ${cr}`
}

/** Marking a mini printed or painted means the whole needed quantity is done. */
export function applyStatus<T extends MiniFields>(mini: T, status: Status): T {
  const { needed, printed, painted } = mini
  return {
    ...mini,
    status,
    printed: status === 'printed' || status === 'painted' ? Math.max(printed, needed) : printed,
    painted: status === 'painted' ? Math.max(painted, needed) : painted
  }
}
