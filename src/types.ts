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
  /** Cover first. MyMiniFactory image addresses, or data URLs for the user's own pictures. */
  images: string[]
}

export interface Mini extends MiniFields {
  id: string
}

export interface Catalogue {
  creatureTypes: string[]
  minis: Mini[]
}
