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

/** Whether a key press should delete the selection. The Mac delete key is Backspace. */
export const isDeleteKey = ({ key, target }: KeyboardEvent) =>
  (key === 'Delete' || key === 'Backspace') && !(target instanceof HTMLInputElement)

/** Sets the counts to match a chosen status. Partial counts are kept if the status allows them. */
export function applyStatus<T extends MiniFields>(mini: T, status: Status): T {
  const { needed } = mini
  const printed = Math.max(mini.printed, needed)
  const painted = Math.max(mini.painted, needed)
  if (status === 'painted') return { ...mini, status, printed, painted }
  if (status === 'printed') {
    return { ...mini, status, printed, painted: mini.painted < needed ? mini.painted : 0 }
  }
  if (status === 'stl' && mini.printed < needed && mini.painted < needed) return { ...mini, status }
  return { ...mini, status, printed: 0, painted: 0 }
}

/** Sets the status to match the counts. */
export function syncStatus<T extends MiniFields>(mini: T): T {
  const { needed, printed, painted } = mini
  // The needed box is briefly empty while someone types a new number
  if (needed < 1) return mini
  if (painted >= needed) return { ...mini, status: 'painted' }
  if (printed >= needed) return { ...mini, status: 'printed' }
  const isMissing = mini.status === 'missing' && printed === 0 && painted === 0
  return { ...mini, status: isMissing ? 'missing' : 'stl' }
}
