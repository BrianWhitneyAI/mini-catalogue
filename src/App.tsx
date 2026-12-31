import { useEffect, useState } from 'react'
import ApiKeyForm from './ApiKeyForm'
import { CHALLENGE_RATINGS, STATUSES, applyStatus, formatCr, isDeleteKey } from './constants'
import { canSaveToFile, type Database } from './database'
import MiniForm from './MiniForm'
import PrintQueue from './PrintQueue'
import Start from './Start'
import type { Catalogue, Mini, MiniFields, Status } from './types'

type SortKey = 'type' | 'cr' | 'name'

const byName = (a: Mini, b: Mini) => a.name.localeCompare(b.name)
const byType = (a: Mini, b: Mini) => a.type.localeCompare(b.type)
const byCr = (a: Mini, b: Mini) => (a.cr ?? -1) - (b.cr ?? -1)

const SORTS: Record<SortKey, (a: Mini, b: Mini) => number> = {
  type: (a, b) => byType(a, b) || byCr(a, b) || byName(a, b),
  cr: (a, b) => byCr(a, b) || byType(a, b) || byName(a, b),
  name: byName
}

export default function App() {
  const [database, setDatabase] = useState<Database>()
  const [{ creatureTypes, minis, plates }, setCatalogue] = useState<Catalogue>({
    creatureTypes: [],
    minis: [],
    plates: []
  })
  const [showingQueue, setShowingQueue] = useState(false)
  const [editingKey, setEditingKey] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Mini | { type: string }>()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<Status>()
  const [type, setType] = useState('')
  const [cr, setCr] = useState('')
  const [sort, setSort] = useState<SortKey>('type')
  const [selectedIds, setSelectedIds] = useState(new Set<string>())

  useEffect(() => {
    if (!database) return
    const warnAboutUnsavedChanges = (event: BeforeUnloadEvent) => {
      if (database.hasUnsavedChanges) event.preventDefault()
    }
    window.addEventListener('beforeunload', warnAboutUnsavedChanges)
    return () => window.removeEventListener('beforeunload', warnAboutUnsavedChanges)
  }, [database])

  useEffect(() => {
    if (selectedIds.size === 0 || editing || editingKey) return
    const deleteOnKey = (event: KeyboardEvent) => {
      if (isDeleteKey(event)) deleteSelected()
    }
    window.addEventListener('keydown', deleteOnKey)
    return () => window.removeEventListener('keydown', deleteOnKey)
  })

  if (!database) {
    return (
      <Start
        onOpen={(opened) => {
          setDatabase(opened)
          setCatalogue(opened.catalogue)
        }}
      />
    )
  }

  async function change(update: (catalogue: Catalogue) => Catalogue) {
    await database!.change(update)
    setCatalogue(database!.catalogue)
    setError('')
  }

  function changeStatus(id: string, newStatus: Status) {
    change((current) => ({
      ...current,
      minis: current.minis.map((mini) => (mini.id === id ? applyStatus(mini, newStatus) : mini))
    })).catch((err: Error) => setError(err.message))
  }

  async function saveMini(fields: MiniFields) {
    const id = editing && 'id' in editing ? editing.id : undefined
    await change((current) => ({
      ...current,
      creatureTypes: [...new Set([...current.creatureTypes, fields.type])].sort((a, b) =>
        a.localeCompare(b)
      ),
      minis: id
        ? current.minis.map((mini) => (mini.id === id ? { id, ...fields } : mini))
        : [...current.minis, { id: crypto.randomUUID(), ...fields }]
    }))
    setEditing(undefined)
  }

  const deleteMinis = (ids: Set<string>) =>
    change((current) => ({
      ...current,
      minis: current.minis.filter((mini) => !ids.has(mini.id)),
      plates: current.plates.map((plate) =>
        plate.completed
          ? plate
          : { ...plate, items: plate.items.filter((item) => !ids.has(item.miniId)) }
      )
    }))

  function queueWarning(ids: Set<string>) {
    const names = plates
      .filter((plate) => !plate.completed && plate.items.some((item) => ids.has(item.miniId)))
      .map((plate) => plate.name)
    if (names.length === 0) return ''
    return ` This also removes ${ids.size === 1 ? 'it' : 'them'} from the print queue: ${names.join(', ')}.`
  }

  async function deleteMini(id: string) {
    await deleteMinis(new Set([id]))
    setEditing(undefined)
  }

  function deleteSelected() {
    const count = selectedIds.size
    const question = `Are you sure you want to delete ${count} ${count === 1 ? 'mini' : 'minis'}?`
    if (!confirm(question + queueWarning(selectedIds))) return
    deleteMinis(selectedIds)
      .then(() => setSelectedIds(new Set()))
      .catch((err: Error) => setError(err.message))
  }

  function deleteType(name: string) {
    const count = minis.filter((mini) => mini.type === name).length
    if (count > 0) {
      alert(
        `${name} still has ${count} ${count === 1 ? 'mini' : 'minis'}. Move or delete them first.`
      )
      return
    }
    if (!confirm(`Delete the creature type ${name}?`)) return
    change((current) => ({
      ...current,
      creatureTypes: current.creatureTypes.filter((option) => option !== name)
    }))
      .then(() => setType(''))
      .catch((err: Error) => setError(err.message))
  }

  const matching = minis.filter(
    (mini) =>
      mini.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!type || mini.type === type) &&
      (!cr || mini.cr === Number(cr))
  )
  const visible = matching.filter((mini) => !status || mini.status === status).sort(SORTS[sort])

  // Deselect minis once they are hidden, so they cannot be deleted unseen
  const visibleSelected = visible.filter((mini) => selectedIds.has(mini.id))
  if (visibleSelected.length < selectedIds.size) {
    setSelectedIds(new Set(visibleSelected.map((mini) => mini.id)))
  }

  const groups = new Map<string, Mini[]>()
  if (sort === 'type' && !search && !status && !cr) {
    // Show empty types too, so each one has an add card
    for (const option of type ? [type] : creatureTypes) groups.set(option, [])
  }
  for (const mini of visible) {
    const heading = { type: mini.type, cr: formatCr(mini.cr), name: 'All minis' }[sort]
    groups.set(heading, [...(groups.get(heading) ?? []), mini])
  }

  return (
    <>
      <header>
        <h1>Mini Catalogue</h1>
        {selectedIds.size > 0 ? (
          <div className="header-actions">
            <span role="status">{selectedIds.size} selected</span>
            <button onClick={() => setSelectedIds(new Set(visible.map((mini) => mini.id)))}>
              Select all
            </button>
            <button onClick={deleteSelected}>Delete</button>
            <button onClick={() => setSelectedIds(new Set())}>Cancel</button>
          </div>
        ) : (
          <div className="header-actions">
            {!canSaveToFile && (
              <button
                onClick={() => {
                  database.download()
                  setCatalogue({ ...database.catalogue })
                }}
              >
                {database.hasUnsavedChanges ? 'Download changes' : 'Download'}
              </button>
            )}
            <button onClick={() => setEditingKey(true)}>API key</button>
            <button onClick={() => setShowingQueue(!showingQueue)}>
              {showingQueue ? 'Catalogue' : 'Print queue'}
            </button>
            {!showingQueue && (
              <button className="primary" onClick={() => setEditing({ type: '' })}>
                Add mini
              </button>
            )}
          </div>
        )}
      </header>

      <main>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {showingQueue ? (
          <PrintQueue minis={minis} plates={plates} onChange={change} onError={setError} />
        ) : (
          <>
            <div className="statuses" role="group" aria-label="Filter by status">
              <button aria-pressed={!status} onClick={() => setStatus(undefined)}>
                <strong>{matching.length}</strong> All
              </button>
              {STATUSES.map(({ value, label }) => (
                <button
                  key={value}
                  aria-pressed={status === value}
                  onClick={() => setStatus(status === value ? undefined : value)}
                >
                  <strong>{matching.filter((mini) => mini.status === value).length}</strong>
                  <span className={`dot ${value}`} /> {label}
                </button>
              ))}
            </div>

            <div className="filters">
              <label className="search">
                Search
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
              </label>
              <label>
                Creature type
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">Any type</option>
                  {creatureTypes.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label>
                Challenge rating
                <select value={cr} onChange={(e) => setCr(e.target.value)}>
                  <option value="">Any CR</option>
                  {CHALLENGE_RATINGS.map((option) => (
                    <option key={option} value={option}>
                      {formatCr(option)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Sort by
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                  <option value="type">Creature type</option>
                  <option value="cr">Challenge rating</option>
                  <option value="name">Name</option>
                </select>
              </label>
            </div>

            {groups.size === 0 && (
              <p className="empty">
                {minis.length === 0
                  ? 'No minis yet. Add your first one, including any you still need to find.'
                  : 'No minis match these filters.'}
              </p>
            )}

            {[...groups].map(([heading, group]) => (
              <section key={heading}>
                <h2>
                  {heading} <span>{group.length}</span>
                  {sort === 'type' && (
                    <button
                      aria-label={`Delete creature type ${heading}`}
                      onClick={() => deleteType(heading)}
                    >
                      Delete type
                    </button>
                  )}
                </h2>
                <ul className="grid">
                  {group.map((mini) => (
                    <li key={mini.id} className={`card ${mini.status}`}>
                      <button
                        className="open"
                        aria-pressed={selectedIds.has(mini.id)}
                        onClick={(e) =>
                          e.shiftKey
                            ? setSelectedIds(selectedIds.symmetricDifference(new Set([mini.id])))
                            : setEditing(mini)
                        }
                      >
                        {mini.images.length > 0 ? (
                          <img src={mini.images[0]} alt="" loading="lazy" />
                        ) : (
                          <span className="placeholder">No image</span>
                        )}
                        <span className="name">{mini.name}</span>
                        <span className="meta">
                          {mini.type}, {formatCr(mini.cr)}
                        </span>
                        {mini.needed > 1 && (
                          <span className="meta">
                            {mini.printed}/{mini.needed} printed, {mini.painted}/{mini.needed}{' '}
                            painted
                          </span>
                        )}
                      </button>
                      <div className="card-footer">
                        <span className={`dot ${mini.status}`} />
                        <select
                          aria-label={`Status of ${mini.name}`}
                          value={mini.status}
                          onChange={(e) => changeStatus(mini.id, e.target.value as Status)}
                        >
                          {STATUSES.map(({ value, label }) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                        {mini.links.map((link, index) => (
                          <a key={link} href={link} target="_blank" rel="noreferrer">
                            {mini.links.length === 1 ? 'STL page' : `STL ${index + 1}`}
                          </a>
                        ))}
                      </div>
                    </li>
                  ))}
                  {sort === 'type' && (
                    <li>
                      <button
                        className="add-card"
                        aria-label={`Add ${heading}`}
                        onClick={() => setEditing({ type: heading })}
                      >
                        +
                      </button>
                    </li>
                  )}
                </ul>
              </section>
            ))}
          </>
        )}
      </main>

      {editing && (
        <MiniForm
          mini={'id' in editing ? editing : undefined}
          defaultType={editing.type}
          creatureTypes={creatureTypes}
          onClose={() => setEditing(undefined)}
          deleteWarning={'id' in editing ? queueWarning(new Set([editing.id])) : ''}
          onSave={saveMini}
          onDelete={deleteMini}
        />
      )}
      {editingKey && <ApiKeyForm onClose={() => setEditingKey(false)} />}
    </>
  )
}
