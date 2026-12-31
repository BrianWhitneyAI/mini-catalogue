import { CREATURE_TYPES } from './constants'
import monsterManual2014 from './monsterManual2014.json'
import monsterManual2024 from './monsterManual2024.json'
import type { Catalogue } from './types'

export const TEMPLATES = [
  { name: 'Empty', creatures: [] },
  { name: '2024 Monster Manual', creatures: monsterManual2024 },
  { name: '2014 Monster Manual', creatures: monsterManual2014 }
]

export type Template = (typeof TEMPLATES)[number]

export const fromTemplate = ({ creatures }: Template): Catalogue => ({
  creatureTypes: CREATURE_TYPES,
  minis: creatures.map((creature) => ({
    id: crypto.randomUUID(),
    ...creature,
    status: 'missing',
    needed: 1,
    printed: 0,
    painted: 0,
    links: [],
    images: []
  })),
  plates: []
})
