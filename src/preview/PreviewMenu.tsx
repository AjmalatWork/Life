import { FlaskConical } from 'lucide-react'
import { useState } from 'react'
import type { MemoryStore } from '../data/store'
import { shiftDays } from '../lib/clock'
import { Dialog } from '../ui/Dialog'
import { emptyState, sampleState } from './sample'

interface Props {
  store: MemoryStore
  online: boolean
  setOnline: (online: boolean) => void
}

/** Temporary controls for judging every state. Removed when real data arrives. */
export function PreviewMenu({ store, online, setOnline }: Props) {
  const [open, setOpen] = useState(false)
  const choices: [string, () => void][] = [
    ['Skip to the next day', () => shiftDays(1)],
    ['Skip 5 days', () => shiftDays(5)],
    [online ? 'Go offline' : 'Go online', () => setOnline(!online)],
    [
      'Loading, for 4 seconds',
      () => {
        store.set({ status: 'loading' })
        setTimeout(() => store.set({ status: 'ready' }), 4000)
      },
    ],
    ['Loading error', () => store.set({ status: 'error' })],
    ['Empty app', () => store.set(emptyState())],
    [
      'Reset sample data',
      () => {
        shiftDays(0)
        setOnline(true)
        store.set(sampleState())
      },
    ],
  ]
  return (
    <>
      <button
        type="button"
        className="icon-button"
        aria-label="Preview controls"
        onClick={() => setOpen(true)}
      >
        <FlaskConical aria-hidden />
      </button>
      {open && (
        <Dialog title="Preview controls" onClose={() => setOpen(false)}>
          <p className="dialog-text">Only in this preview, for trying out each state.</p>
          <div className="menu">
            {choices.map(([label, action]) => (
              <button
                type="button"
                key={label}
                onClick={() => {
                  setOpen(false)
                  action()
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </>
  )
}
