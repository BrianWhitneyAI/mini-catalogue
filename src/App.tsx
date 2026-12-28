import { useEffect, useState } from 'react'
import { listMinis, updateMini } from './api'
import { CHALLENGE_RATINGS, CREATURE_TYPES, STATUSES, applyStatus, formatCr } from './constants'
import MiniForm from './MiniForm'
import type { Mini, Status } from './types'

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
  const [minis, setMinis] = useState<Mini[]>()
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Mini | { type: string }>()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<Status>()
  const [type, setType] = useState('')
  const [cr, setCr] = useState('')
  const [sort, setSort] = useState<SortKey>('type')

  const refresh = () =>
    listMinis()
      .then(setMinis)
      .catch((err: Error) => setError(err.message))

  useEffect(() => {
    refresh()
  }, [])

  async function changeStatus(mini: Mini, newStatus: Status) {
    try {
      await updateMini(mini.id, applyStatus(mini, newStatus))
      setError('')
      await refresh()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (!minis) return <p className="empty">{error || 'Loading…'}</p>

  const matching = minis.filter(
    (mini) =>
      mini.name.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!type || mini.type === type) &&
      (!cr || mini.cr === Number(cr))
  )
  const visible = matching.filter((mini) => !status || mini.status === status).sort(SORTS[sort])

  const groups = new Map<string, Mini[]>()
  if (sort === 'type' && !search && !status && !cr) {
    // Show empty types too, so each one has an add card
    for (const option of type ? [type] : CREATURE_TYPES) groups.set(option, [])
  }
  for (const mini of visible) {
    const heading = { type: mini.type, cr: formatCr(mini.cr), name: 'All minis' }[sort]
    groups.set(heading, [...(groups.get(heading) ?? []), mini])
  }

  return (
    <>
      <header>
        <h1>Mini Catalogue</h1>
        <button className="primary" onClick={() => setEditing({ type: '' })}>
          Add mini
        </button>
      </header>

      <main>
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
              {CREATURE_TYPES.map((option) => (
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

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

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
            </h2>
            <ul className="grid">
              {group.map((mini) => (
                <li key={mini.id} className={`card ${mini.status}`}>
                  <button className="open" onClick={() => setEditing(mini)}>
                    {mini.images.length > 0 ? (
                      <img src={`/images/${mini.images[0]}`} alt="" loading="lazy" />
                    ) : (
                      <span className="placeholder">No image</span>
                    )}
                    <span className="name">{mini.name}</span>
                    <span className="meta">
                      {mini.type}, {formatCr(mini.cr)}
                    </span>
                    {mini.needed > 1 && (
                      <span className="meta">
                        {mini.printed}/{mini.needed} printed, {mini.painted}/{mini.needed} painted
                      </span>
                    )}
                  </button>
                  <div className="card-footer">
                    <span className={`dot ${mini.status}`} />
                    <select
                      aria-label={`Status of ${mini.name}`}
                      value={mini.status}
                      onChange={(e) => changeStatus(mini, e.target.value as Status)}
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
      </main>

      {editing && (
        <MiniForm
          mini={'id' in editing ? editing : undefined}
          defaultType={editing.type}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            refresh()
          }}
        />
      )}
    </>
  )
}
