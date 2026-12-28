import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import { createMini, deleteMini, findMmfImages, updateMini } from './api'
import { CHALLENGE_RATINGS, CREATURE_TYPES, STATUSES, applyStatus, formatCr } from './constants'
import monsters from './monsters.json'
import type { Mini, MiniFields, Status } from './types'

interface Props {
  mini?: Mini
  defaultType: string
  onClose: () => void
  onSaved: () => void
}

export default function MiniForm({ mini, defaultType, onClose, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [fields, setFields] = useState<MiniFields>({
    name: mini?.name ?? '',
    type: mini?.type ?? defaultType,
    cr: mini?.cr ?? null,
    status: mini?.status ?? 'stl',
    needed: mini?.needed ?? 1,
    printed: mini?.printed ?? 0,
    painted: mini?.painted ?? 0,
    links: mini?.links ?? [],
    images: mini?.images ?? []
  })
  const [selected, setSelected] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const update = (changes: Partial<MiniFields>) => setFields({ ...fields, ...changes })

  function changeName(name: string) {
    const monster = monsters.find((m) => m.name.toLowerCase() === name.trim().toLowerCase())
    update(monster ? { name, type: monster.type, cr: monster.cr } : { name })
  }

  // Images load asynchronously, so append to the latest state rather than this render's
  const addImages = (images: string[]) =>
    setFields((current) => ({ ...current, images: [...new Set([...current.images, ...images])] }))

  function readImages(files: File[]) {
    for (const file of files) {
      const reader = new FileReader()
      reader.onload = () => addImages([reader.result as string])
      reader.readAsDataURL(file)
    }
  }

  function pasteImages(event: ClipboardEvent) {
    const files = [...event.clipboardData.files].filter(({ type }) => type.startsWith('image/'))
    if (files.length === 0) return
    event.preventDefault()
    readImages(files)
  }

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    run(async () => {
      const input = {
        ...fields,
        name: fields.name.trim(),
        links: fields.links.filter((link) => link)
      }
      await (mini ? updateMini(mini.id, input) : createMini(input))
      onSaved()
    })
  }

  const { images } = fields
  const selectedImage = images[selected]
  const otherImages = images.filter((_, index) => index !== selected)
  const imageUrl = (image: string) => (mini?.images.includes(image) ? `/images/${image}` : image)

  function replaceImages(newImages: string[]) {
    update({ images: newImages })
    setSelected(0)
  }

  return (
    <dialog ref={dialog} onClose={onClose} onPaste={pasteImages} aria-labelledby="form-title">
      <form onSubmit={submit}>
        <h2 id="form-title">{mini ? 'Edit mini' : 'Add mini'}</h2>

        <div className="form-body">
          <div className="image-field">
            {selectedImage ? (
              <>
                <img src={imageUrl(selectedImage)} alt="Selected image" />
                <div className="image-actions">
                  <button
                    type="button"
                    disabled={selected === 0}
                    onClick={() => replaceImages([selectedImage, ...otherImages])}
                  >
                    {selected === 0 ? 'Cover' : 'Make cover'}
                  </button>
                  <button type="button" onClick={() => replaceImages(otherImages)}>
                    Remove
                  </button>
                </div>
              </>
            ) : (
              <span className="placeholder">Paste images here</span>
            )}
            {images.length > 1 && (
              <div className="thumbnails">
                {images.map((image, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={index === 0 ? 'Show cover image' : `Show image ${index + 1}`}
                    aria-pressed={index === selected}
                    onClick={() => setSelected(index)}
                  >
                    <img src={imageUrl(image)} alt="" />
                  </button>
                ))}
              </div>
            )}
            <label>
              Upload images
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={(e) => {
                  readImages([...(e.target.files ?? [])])
                  e.target.value = ''
                }}
              />
            </label>
          </div>

          <div className="fields">
            <label>
              Name
              <input
                list="monsters"
                value={fields.name}
                onChange={(e) => changeName(e.target.value)}
                pattern=".*\S.*"
                required
                autoFocus
              />
              <datalist id="monsters">
                {monsters.map(({ name }) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </label>
            <label>
              Creature type
              <select
                value={fields.type}
                onChange={(e) => update({ type: e.target.value })}
                required
              >
                <option value="">Choose a type</option>
                {CREATURE_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label>
              Challenge rating
              <select
                value={fields.cr ?? ''}
                onChange={(e) =>
                  update({ cr: e.target.value === '' ? null : Number(e.target.value) })
                }
              >
                <option value="">No CR</option>
                {CHALLENGE_RATINGS.map((cr) => (
                  <option key={cr} value={cr}>
                    {formatCr(cr)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={fields.status}
                onChange={(e) => setFields(applyStatus(fields, e.target.value as Status))}
              >
                {STATUSES.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div className="counts">
              {(['needed', 'printed', 'painted'] as const).map((count) => (
                <label key={count}>
                  {count}
                  <input
                    type="number"
                    min={count === 'needed' ? 1 : 0}
                    value={fields[count]}
                    onChange={(e) => update({ [count]: Number(e.target.value) })}
                    required
                  />
                </label>
              ))}
            </div>
            {[...fields.links, ''].map((link, index) => (
              <div key={index} className="link-field">
                <label>
                  {index === 0 ? 'MyMiniFactory link' : 'Another link'}
                  <input
                    type="url"
                    value={link}
                    onChange={(e) =>
                      update({ links: fields.links.toSpliced(index, 1, e.target.value) })
                    }
                  />
                </label>
                {link && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => run(async () => addImages(await findMmfImages(link)))}
                    >
                      Get images
                    </button>
                    <button
                      type="button"
                      aria-label="Remove link"
                      title="Remove link"
                      onClick={() => update({ links: fields.links.toSpliced(index, 1) })}
                    >
                      ✕
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <div className="actions">
          {mini && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => {
                if (!confirm(`Delete ${mini.name}?`)) return
                run(async () => {
                  await deleteMini(mini.id)
                  onSaved()
                })
              }}
            >
              Delete
            </button>
          )}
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
