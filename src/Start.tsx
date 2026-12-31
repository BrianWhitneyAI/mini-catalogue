import { useEffect, useState } from 'react'
import {
  Database,
  canSaveToFile,
  createFile,
  getHandle,
  newCatalogue,
  openHandle,
  pickFile
} from './database'
import { TEMPLATES } from './templates'

export default function Start({ onOpen }: { onOpen: (database: Database) => void }) {
  const [last, setLast] = useState<FileSystemFileHandle>()
  const [template, setTemplate] = useState(TEMPLATES[0])
  const [error, setError] = useState('')

  useEffect(() => {
    if (canSaveToFile) getHandle('last').then(setLast, () => {})
  }, [])

  async function open(action: () => Promise<Database>) {
    setError('')
    try {
      onOpen(await action())
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError((err as Error).message)
    }
  }

  const templateSelect = (
    <label>
      Template for a new catalogue
      <select
        value={template.name}
        onChange={(e) => setTemplate(TEMPLATES.find(({ name }) => name === e.target.value)!)}
      >
        {TEMPLATES.map(({ name, creatures }) => (
          <option key={name} value={name}>
            {creatures.length > 0 ? `${name} (${creatures.length} creatures)` : name}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <main className="start">
      <h1>Mini Catalogue</h1>
      <p>
        Track your 3D printed D&amp;D minis by creature type, challenge rating, and status. Your
        catalogue is a file on your own device; nothing is uploaded.
      </p>
      {canSaveToFile ? (
        <>
          {last && (
            <button className="primary" onClick={() => open(() => openHandle(last))}>
              Continue with {last.name}
            </button>
          )}
          <button onClick={() => open(pickFile)}>Open a catalogue</button>
          {templateSelect}
          <button onClick={() => open(() => createFile(template))}>Start a new catalogue</button>
        </>
      ) : (
        <>
          <p>
            This browser cannot save to a file directly, so download your catalogue after making
            changes. Chrome and Edge on a computer save automatically.
          </p>
          <label>
            Open a catalogue
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) open(async () => new Database(file.name, await file.text()))
              }}
            />
          </label>
          {templateSelect}
          <button
            onClick={() => onOpen(new Database('mini-catalogue.json', newCatalogue(template)))}
          >
            Start a new catalogue
          </button>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </main>
  )
}
