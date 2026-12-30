import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface Props {
  disabled: boolean
  onSave: (title: string) => void
}

export function Capture({ disabled, onSave }: Props) {
  const [text, setText] = useState('')
  const [savedCount, setSavedCount] = useState(0)
  const [justSaved, setJustSaved] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!savedCount) return
    setJustSaved(true)
    const timer = setTimeout(() => setJustSaved(false), 1500)
    return () => clearTimeout(timer)
  }, [savedCount])

  return (
    <form
      className="capture"
      onSubmit={(e) => {
        e.preventDefault()
        const title = text.trim()
        input.current?.focus()
        if (!title) return
        onSave(title)
        setText('')
        setSavedCount((n) => n + 1)
      }}
    >
      <input
        ref={input}
        id="capture"
        value={text}
        disabled={disabled}
        onChange={(e) => {
          setText(e.target.value)
          setJustSaved(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') e.currentTarget.blur()
        }}
        placeholder={justSaved ? 'Saved to Inbox' : 'Add to Inbox'}
        aria-label="Add to Inbox"
        aria-keyshortcuts="n"
        autoComplete="off"
        autoCapitalize="sentences"
        enterKeyHint="done"
        maxLength={500}
      />
      <span className="visually-hidden" role="status">
        {justSaved ? 'Saved to Inbox' : ''}
      </span>
      {/* Keeping pointerdown from moving focus stops the phone keyboard closing. */}
      <button
        type="submit"
        aria-label="Save"
        disabled={disabled || !text.trim()}
        onPointerDown={(e) => e.preventDefault()}
        onMouseDown={(e) => e.preventDefault()}
      >
        <Plus aria-hidden />
      </button>
    </form>
  )
}
