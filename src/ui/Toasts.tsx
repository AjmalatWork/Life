import { useCallback, useRef, useState } from 'react'

export interface Toast {
  id: number
  message: string
  undo?: () => void
}

const DURATION = 5000

/** Several can show at once, so ticking off three things keeps three Undos. */
export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)
  const dismiss = useCallback(
    (id: number) => setToasts((all) => all.filter((t) => t.id !== id)),
    [],
  )
  const show = useCallback(
    (message: string, undo?: () => void) => {
      const id = nextId.current++
      setToasts((all) => [...all.filter((t) => t.undo), { id, message, undo }])
      setTimeout(() => dismiss(id), undo ? DURATION : 2500)
    },
    [dismiss],
  )
  return { toasts, show, dismiss }
}

export function Toasts({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: number) => void }) {
  return (
    <div className="toasts" role="status">
      {toasts.map((toast) => (
        <div className="toast" key={toast.id}>
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo!()
                dismiss(toast.id)
              }}
            >
              Undo
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
