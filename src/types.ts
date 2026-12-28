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
  /** Filenames in data/images, cover first. New images are sent as http(s) or data URLs. */
  images: string[]
}

export interface Mini extends MiniFields {
  id: string
}
