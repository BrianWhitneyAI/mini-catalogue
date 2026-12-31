import { useState } from 'react'
import { syncStatus } from './constants'
import { canSaveToFile, getHandle, saveHandle } from './database'
import PlateForm from './PlateForm'
import type { Catalogue, Mini, Plate, PlateFields } from './types'

interface Props {
  minis: Mini[]
  plates: Plate[]
  onChange: (update: (catalogue: Catalogue) => Catalogue) => Promise<void>
  onError: (message: string) => void
}

export default function PrintQueue({ minis, plates, onChange, onError }: Props) {
  const [editing, setEditing] = useState<Plate | 'new'>()

  const queued = plates.filter((plate) => !plate.completed)
  const completed = plates.filter((plate) => plate.completed)
  const minisById = new Map(minis.map((mini) => [mini.id, mini]))

  // Counts prints from earlier plates too, so a later plate can be the one that goes over
  const planned = new Map(minis.map((mini) => [mini.id, mini.printed]))
  const totals = queued.map((plate) =>
    plate.items.map(({ miniId, quantity }) => {
      const total = (planned.get(miniId) ?? 0) + quantity
      planned.set(miniId, total)
      return total
    })
  )

  const lastNumber = Math.max(
    0,
    ...plates.map((plate) => Number(plate.name.match(/^Plate (\d+)$/)?.[1] ?? 0))
  )

  const change = (update: (catalogue: Catalogue) => Catalogue) =>
    onChange(update).catch((err: Error) => onError(err.message))

  async function savePlate(fields: PlateFields, handle?: FileSystemFileHandle) {
    const id = editing === 'new' ? crypto.randomUUID() : editing!.id
    if (handle) await saveHandle(id, handle)
    await onChange((current) => ({
      ...current,
      plates:
        editing === 'new'
          ? [...current.plates, { id, completed: false, ...fields }]
          : current.plates.map((plate) => (plate.id === id ? { ...plate, ...fields } : plate))
    }))
    setEditing(undefined)
  }

  function setCompleted(id: string, isCompleted: boolean) {
    change((current) => {
      const plate = current.plates.find((option) => option.id === id)
      // A double click must not count the plate twice
      if (!plate || plate.completed === isCompleted) return current
      const quantities = new Map(plate.items.map((item) => [item.miniId, item.quantity]))
      const currentIds = new Set(current.minis.map((mini) => mini.id))
      return {
        ...current,
        minis: current.minis.map((mini) => {
          const quantity = quantities.get(mini.id)
          if (!quantity) return mini
          const printed = mini.printed + (isCompleted ? quantity : -quantity)
          return syncStatus({ ...mini, printed: Math.max(0, printed) })
        }),
        // First, so it is the latest completed plate, or next in the queue again
        plates: [
          {
            ...plate,
            completed: isCompleted,
            items: plate.items.filter((item) => currentIds.has(item.miniId))
          },
          ...current.plates.filter((option) => option.id !== id)
        ]
      }
    })
  }

  function movePlate(id: string, step: number) {
    change((current) => {
      const waiting = current.plates.filter((plate) => !plate.completed)
      const index = waiting.findIndex((plate) => plate.id === id)
      if (!waiting[index] || !waiting[index + step]) return current
      return {
        ...current,
        plates: [
          ...waiting.toSpliced(index, 1).toSpliced(index + step, 0, waiting[index]),
          ...current.plates.filter((plate) => plate.completed)
        ]
      }
    })
  }

  function deletePlate({ id, name }: Plate) {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return
    change((current) => ({
      ...current,
      plates: current.plates.filter((plate) => plate.id !== id)
    }))
  }

  async function showFile({ id, file }: Plate) {
    try {
      const handle = await getHandle(id)
      if (!handle) {
        throw new Error(`This browser does not know where ${file} is. Edit the plate to choose it.`)
      }
      // Web pages cannot open Finder, but the file chooser can start in the file's folder
      await window.showOpenFilePicker({ startIn: handle })
    } catch (err) {
      if ((err as Error).name !== 'AbortError') onError((err as Error).message)
    }
  }

  const plateFile = (plate: Plate) =>
    plate.file && (
      <div className="plate-file">
        <span>{plate.file}</span>
        {canSaveToFile && <button onClick={() => showFile(plate)}>Show file</button>}
      </div>
    )

  return (
    <>
      <section>
        <h2>
          Print queue <span>{queued.length}</span>
        </h2>
        <ol className="plates">
          {queued.map((plate, index) => (
            <li key={plate.id} className="plate">
              <h3>{plate.name}</h3>
              <ul>
                {plate.items.map(({ miniId, name, quantity }, itemIndex) => {
                  const mini = minisById.get(miniId)
                  const total = totals[index][itemIndex]
                  return (
                    <li key={miniId}>
                      {quantity} × {mini?.name ?? name}
                      {mini && total > mini.needed && (
                        <span className="warning">
                          Makes {total}, only {mini.needed} needed
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
              {plateFile(plate)}
              <div className="plate-actions">
                <button
                  className="primary"
                  disabled={plate.items.length === 0}
                  onClick={() => setCompleted(plate.id, true)}
                >
                  Mark as completed
                </button>
                <button onClick={() => setEditing(plate)}>Edit</button>
                <button onClick={() => deletePlate(plate)}>Delete</button>
                <button
                  aria-label={`Move ${plate.name} earlier`}
                  title="Move earlier"
                  disabled={index === 0}
                  onClick={() => movePlate(plate.id, -1)}
                >
                  ↑
                </button>
                <button
                  aria-label={`Move ${plate.name} later`}
                  title="Move later"
                  disabled={index === queued.length - 1}
                  onClick={() => movePlate(plate.id, 1)}
                >
                  ↓
                </button>
              </div>
            </li>
          ))}
          <li>
            <button className="add-card" aria-label="Add plate" onClick={() => setEditing('new')}>
              +
            </button>
          </li>
        </ol>
      </section>

      {completed.length > 0 && (
        <section>
          <h2>
            Completed <span>{completed.length}</span>
          </h2>
          <ul className="plates">
            {completed.map((plate) => (
              <li key={plate.id} className="plate">
                <h3>{plate.name}</h3>
                <ul>
                  {plate.items.map(({ miniId, name, quantity }) => (
                    <li key={miniId}>
                      {quantity} × {minisById.get(miniId)?.name ?? name}
                    </li>
                  ))}
                </ul>
                {plateFile(plate)}
                <div className="plate-actions">
                  <button onClick={() => setCompleted(plate.id, false)}>Undo</button>
                  <button onClick={() => deletePlate(plate)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing && (
        <PlateForm
          plate={editing === 'new' ? undefined : editing}
          defaultName={`Plate ${lastNumber + 1}`}
          minis={minis}
          onClose={() => setEditing(undefined)}
          onSave={savePlate}
        />
      )}
    </>
  )
}
