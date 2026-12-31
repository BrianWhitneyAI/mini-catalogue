import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import {
  CHALLENGE_RATINGS,
  STATUSES,
  applyStatus,
  formatCr,
  isDeleteKey,
  syncStatus
} from './constants'
import monsters from './monsters.json'
import { findImages } from './myminifactory'
import type { Mini, MiniFields, Status } from './types'

const NEW_TYPE = '__new__'

interface Props {
  mini?: Mini
  defaultType: string
  creatureTypes: string[]
  deleteWarning: string
  onClose: () => void
  onSave: (fields: MiniFields) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export default function MiniForm({
  mini,
  defaultType,
  creatureTypes,
  deleteWarning,
  onClose,
  onSave,
  onDelete
}: Props) {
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
  const [addingType, setAddingType] = useState(false)
  const [imageLink, setImageLink] = useState('')
  const [selected, setSelected] = useState(0)
  const [removing, setRemoving] = useState(new Set<number>())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    if (removing.size === 0) return
    const removeOnKey = (event: KeyboardEvent) => {
      if (isDeleteKey(event)) removeSelected()
    }
    window.addEventListener('keydown', removeOnKey)
    return () => window.removeEventListener('keydown', removeOnKey)
  })

  const update = (changes: Partial<MiniFields>) => setFields({ ...fields, ...changes })

  function changeName(name: string) {
    const monster = monsters.find((m) => m.name.toLowerCase() === name.trim().toLowerCase())
    update(monster ? { name, type: monster.type, cr: monster.cr } : { name })
  }

  // Images load asynchronously, so append to the latest state rather than this render's
  const addImages = (images: string[]) =>
    setFields((current) => ({ ...current, images: [...new Set([...current.images, ...images])] }))

  // Pictures are stored inside the catalogue file, so keep them small
  async function shrinkImage(file: File) {
    const bitmap = await createImageBitmap(file).catch(() => {
      throw new Error(`${file.name} is not an image this browser can read`)
    })
    const scale = Math.min(1, 720 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.85)
  }

  const readImages = (files: File[]) =>
    run(async () => addImages(await Promise.all(files.map(shrinkImage))))

  async function checkImageLink() {
    const link = imageLink.trim().replace(/^http:/i, 'https:')
    const image = new Image()
    image.src = link
    const loaded = await image.decode().then(
      () => true,
      () => false
    )
    if (!loaded || !/^(https|data):/.test(link)) {
      throw new Error(
        'No image could be loaded from that address. Right click the picture and choose Copy Image Address.'
      )
    }
    return link
  }

  const addImageLink = () =>
    run(async () => {
      addImages([await checkImageLink()])
      setImageLink('')
    })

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
    const type = fields.type.trim()
    run(async () => {
      const images = imageLink ? [...fields.images, await checkImageLink()] : fields.images
      await onSave({
        ...fields,
        images: [...new Set(images)],
        name: fields.name.trim(),
        type: creatureTypes.find((t) => t.toLowerCase() === type.toLowerCase()) ?? type,
        links: fields.links.filter((link) => link)
      })
    })
  }

  const { images } = fields
  const selectedImage = images[selected]
  const otherImages = images.filter((_, index) => index !== selected)

  function replaceImages(newImages: string[]) {
    update({ images: newImages })
    setSelected(0)
    setRemoving(new Set())
  }

  function removeSelected() {
    const count = removing.size
    if (confirm(`Are you sure you want to remove ${count} ${count === 1 ? 'image' : 'images'}?`)) {
      replaceImages(images.filter((_, index) => !removing.has(index)))
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} onPaste={pasteImages} aria-labelledby="form-title">
      <form onSubmit={submit}>
        <h2 id="form-title">{mini ? 'Edit mini' : 'Add mini'}</h2>

        <div className="form-body">
          <div className="image-field">
            {selectedImage ? (
              <>
                <img src={selectedImage} alt="Selected image" />
                {removing.size > 0 ? (
                  <div className="image-actions">
                    <button type="button" onClick={() => setRemoving(new Set(images.keys()))}>
                      Select all
                    </button>
                    <button type="button" onClick={() => setRemoving(new Set())}>
                      Cancel
                    </button>
                    <button type="button" className="wide" onClick={removeSelected}>
                      Remove {removing.size} selected
                    </button>
                  </div>
                ) : (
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
                )}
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
                    className={removing.has(index) ? 'checked' : undefined}
                    aria-label={index === 0 ? 'Show cover image' : `Show image ${index + 1}`}
                    aria-pressed={index === selected}
                    onClick={(e) =>
                      e.shiftKey
                        ? setRemoving(removing.symmetricDifference(new Set([index])))
                        : setSelected(index)
                    }
                  >
                    <img src={image} alt="" />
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
            <div className="link-field">
              <label>
                Image address
                <input
                  type="url"
                  value={imageLink}
                  onChange={(e) => setImageLink(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' || !imageLink) return
                    e.preventDefault()
                    addImageLink()
                  }}
                />
              </label>
              <button type="button" disabled={busy || !imageLink} onClick={addImageLink}>
                Add
              </button>
            </div>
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
            {addingType ? (
              <div className="link-field">
                <label>
                  New creature type
                  <input
                    value={fields.type}
                    onChange={(e) => update({ type: e.target.value })}
                    pattern=".*\S.*"
                    required
                    autoFocus
                  />
                </label>
                <button
                  type="button"
                  aria-label="Choose an existing type"
                  title="Choose an existing type"
                  onClick={() => {
                    setAddingType(false)
                    update({ type: defaultType })
                  }}
                >
                  ✕
                </button>
              </div>
            ) : (
              <label>
                Creature type
                <select
                  value={fields.type}
                  onChange={(e) => {
                    const isNew = e.target.value === NEW_TYPE
                    setAddingType(isNew)
                    update({ type: isNew ? '' : e.target.value })
                  }}
                  required
                >
                  <option value="">Choose a type</option>
                  {[...new Set([...creatureTypes, fields.type])].filter(Boolean).map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                  <option value={NEW_TYPE}>Add a new type…</option>
                </select>
              </label>
            )}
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
                    onChange={(e) =>
                      setFields(syncStatus({ ...fields, [count]: Number(e.target.value) }))
                    }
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
                      onClick={() => run(async () => addImages(await findImages(link)))}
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
                if (confirm(`Delete ${mini.name}?${deleteWarning}`)) run(() => onDelete(mini.id))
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
