import { syncStatus } from './constants'
import { fromTemplate, type Template } from './templates'
import type { Catalogue } from './types'

export const canSaveToFile = 'showOpenFilePicker' in window

const FILE_TYPES = [
  { description: 'Mini catalogue', accept: { 'application/json': ['.json' as const] } }
]

const serialize = (catalogue: Catalogue) => JSON.stringify(catalogue, null, 2)

export const newCatalogue = (template: Template) => serialize(fromTemplate(template))

function parse(text: string): Catalogue {
  let content: Partial<Catalogue> | null = null
  try {
    content = JSON.parse(text)
  } catch {
    // Reported below, like any other file that is not a catalogue
  }
  // Files from before the print queue have no plates
  const { creatureTypes, minis, plates = [] } = content ?? {}
  const isCatalogue =
    Array.isArray(creatureTypes) &&
    Array.isArray(minis) &&
    minis.every(
      (mini) =>
        typeof mini?.name === 'string' &&
        Array.isArray(mini.links) &&
        Array.isArray(mini.images) &&
        mini.images.every((image) => /^(https|data):/.test(image))
    ) &&
    Array.isArray(plates) &&
    plates.every((plate) => typeof plate?.name === 'string' && Array.isArray(plate.items))
  if (!isCatalogue) throw new Error('That file is not a mini catalogue')
  return {
    creatureTypes: [...new Set([...creatureTypes, ...minis.map((mini) => mini.type)])],
    minis: minis.map(syncStatus),
    plates
  }
}

export class Database {
  readonly name: string
  catalogue: Catalogue
  hasUnsavedChanges = false
  private text: string
  private handle?: FileSystemFileHandle
  private queue: Promise<unknown> = Promise.resolve()

  constructor(name: string, text: string, handle?: FileSystemFileHandle) {
    this.name = name
    this.catalogue = parse(text)
    this.text = text
    this.handle = handle
  }

  /** Applies changes one at a time. If the file cannot be written, the change is dropped. */
  change(update: (catalogue: Catalogue) => Catalogue): Promise<void> {
    const result = this.queue.then(async () => {
      const catalogue = update(this.catalogue)
      if (this.handle) await this.write(this.handle, serialize(catalogue))
      else this.hasUnsavedChanges = true
      this.catalogue = catalogue
    })
    this.queue = result.catch(() => {})
    return result
  }

  download(): void {
    const url = URL.createObjectURL(
      new Blob([serialize(this.catalogue)], { type: 'application/json' })
    )
    const link = document.createElement('a')
    link.href = url
    link.download = this.name
    link.click()
    URL.revokeObjectURL(url)
    this.hasUnsavedChanges = false
  }

  private async write(handle: FileSystemFileHandle, text: string): Promise<void> {
    const file = await handle.getFile()
    if ((await file.text()) !== this.text) {
      throw new Error('This file was changed somewhere else. Reload the page and open it again.')
    }
    const writable = await handle.createWritable()
    await writable.write(text)
    await writable.close()
    this.text = text
  }
}

export async function openHandle(handle: FileSystemFileHandle): Promise<Database> {
  if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') {
    throw new Error('The app needs permission to save changes to that file')
  }
  const file = await handle.getFile()
  const database = new Database(file.name, await file.text(), handle)
  await saveHandle('last', handle)
  return database
}

export async function pickFile(): Promise<Database> {
  const [handle] = await window.showOpenFilePicker({ types: FILE_TYPES })
  return openHandle(handle)
}

export async function createFile(template: Template): Promise<Database> {
  const handle = await window.showSaveFilePicker({
    types: FILE_TYPES,
    suggestedName: 'mini-catalogue.json'
  })
  const writable = await handle.createWritable()
  await writable.write(newCatalogue(template))
  await writable.close()
  return openHandle(handle)
}

// File handles can only be stored in IndexedDB, not localStorage
function withHandleStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('mini-catalogue', 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore('handles')
    opening.onerror = () => reject(opening.error)
    opening.onsuccess = () => {
      const request = action(opening.result.transaction('handles', mode).objectStore('handles'))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    }
  })
}

export const saveHandle = (key: string, handle: FileSystemFileHandle) =>
  withHandleStore('readwrite', (store) => store.put(handle, key))

export const getHandle = (key: string): Promise<FileSystemFileHandle | undefined> =>
  withHandleStore('readonly', (store) => store.get(key))
