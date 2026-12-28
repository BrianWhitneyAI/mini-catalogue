import { useEffect, useRef, useState } from 'react'
import { getApiKey, setApiKey } from './myminifactory'

export default function ApiKeyForm({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [key, setKey] = useState(getApiKey)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="key-title">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setApiKey(key.trim())
          onClose()
        }}
      >
        <h2 id="key-title">MyMiniFactory API key</h2>
        <p>
          Needed to get images from links. Create one in the developer section of your MyMiniFactory
          account settings. It is kept in this browser and only sent to MyMiniFactory.
        </p>
        <label>
          API key
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
        </label>
        <div className="actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">Save</button>
        </div>
      </form>
    </dialog>
  )
}
