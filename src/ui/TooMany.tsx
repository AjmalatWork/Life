import { TOP_LIMIT, type Slot } from '../lib/tasks'
import { useApp } from './app-context'

/** Only reachable when two offline devices each filled the same day, or by Undo. */
export function TooMany({ slot, count }: { slot: Slot; count: number }) {
  const { trim } = useApp()
  if (count <= TOP_LIMIT) return null
  return (
    <div className="notice">
      <p>
        {count} tasks are planned for {slot}.
      </p>
      <button type="button" onClick={() => trim(slot)}>
        Send one back
      </button>
    </div>
  )
}
