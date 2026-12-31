import { useEffect, useRef, useState, type FormEvent } from 'react'
import { formatCr } from './constants'
import { canSaveToFile } from './database'
import type { Mini, Plate, PlateFields } from './types'

interface Props {
  plate?: Plate
  defaultName: string
  minis: Mini[]
  onClose: () => void
  onSave: (fields: PlateFields, handle?: FileSystemFileHandle) => Promise<void>
}

export default function PlateForm({ plate, defaultName, minis, onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState(plate?.name ?? defaultName)
  const [file, setFile] = useState(plate?.file)
  const [handle, setHandle] = useState<FileSystemFileHandle>()
  const [items, setItems] = useState(plate?.items ?? [])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const query = search.trim().toLowerCase()
  const matches = query
    ? minis
        .filter(
          (mini) =>
            mini.name.toLowerCase().includes(query) &&
            !items.some((item) => item.miniId === mini.id)
        )
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, 6)
    : []

  function addMini(mini: Mini) {
    setItems([...items, { miniId: mini.id, name: mini.name, quantity: 1 }])
    setSearch('')
  }

  async function chooseFile() {
    try {
      const [chosen] = await window.showOpenFilePicker()
      setHandle(chosen)
      setFile(chosen.name)
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError((err as Error).message)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSave({ name: name.trim(), file, items }, handle)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="plate-title">
      <form onSubmit={submit}>
        <h2 id="plate-title">{plate ? 'Edit plate' : 'Add plate'}</h2>

        <div className="fields plate-fields">
          <label>
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              pattern=".*\S.*"
              required
            />
          </label>
          {(file || canSaveToFile) && (
            <div className="plate-file">
              <span>{file ?? 'No STL or sliced file'}</span>
              {canSaveToFile && (
                <button type="button" onClick={chooseFile}>
                  Choose file
                </button>
              )}
              {file && (
                <button
                  type="button"
                  aria-label="Remove file"
                  title="Remove file"
                  onClick={() => {
                    setFile(undefined)
                    setHandle(undefined)
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          )}
          {items.map((item, index) => (
            <div key={item.miniId} className="plate-item">
              <input
                type="number"
                aria-label={`Quantity of ${item.name}`}
                min={1}
                value={item.quantity || ''}
                onChange={(e) =>
                  setItems(items.with(index, { ...item, quantity: Number(e.target.value) }))
                }
                required
              />
              <span>× {minis.find((mini) => mini.id === item.miniId)?.name ?? item.name}</span>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                title="Remove"
                onClick={() => setItems(items.toSpliced(index, 1))}
              >
                ✕
              </button>
            </div>
          ))}
          <label>
            Search for a mini to add
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || !query) return
                e.preventDefault()
                if (matches.length > 0) addMini(matches[0])
              }}
              autoFocus
            />
          </label>
          {matches.map((mini) => (
            <button key={mini.id} type="button" className="match" onClick={() => addMini(mini)}>
              {mini.name}
              <span>
                {mini.type}, {formatCr(mini.cr)}, {mini.printed}/{mini.needed} printed
              </span>
            </button>
          ))}
          {query && matches.length === 0 && <span>No other minis match.</span>}
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <div className="actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            Save
          </button>
        </div>
      </form>
    </dialog>
  )
}
