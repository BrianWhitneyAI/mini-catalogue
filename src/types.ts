export type Status = 'painted' | 'printed' | 'stl' | 'missing'

export interface MiniFields {
  name: string
  type: string
  cr: number | null
  status: Status
  needed: number
  printed: number
  painted: number
  links: string[]
  /** Cover first. Web addresses, or data URLs for the user's own pictures. */
  images: string[]
}

export interface Mini extends MiniFields {
  id: string
}

export interface PlateItem {
  miniId: string
  /** Shown on completed plates if the mini has been deleted. */
  name: string
  quantity: number
}

export interface PlateFields {
  name: string
  /** Name of the plate's STL or sliced file. Its handle is kept in the browser, by plate id. */
  file?: string
  items: PlateItem[]
}

export interface Plate extends PlateFields {
  id: string
  completed: boolean
}

export interface Catalogue {
  creatureTypes: string[]
  minis: Mini[]
  /** Queued plates are in print order. Completed plates are latest first. */
  plates: Plate[]
}
