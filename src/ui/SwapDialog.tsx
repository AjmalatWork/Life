import type { Task } from '../lib/model'
import type { Slot } from '../lib/tasks'
import { Dialog } from './Dialog'

interface Props {
  slot: Slot
  /** The task waiting for a place, or null when the day already has too many. */
  incoming: Task | null
  choices: Task[]
  onChoose: (task: Task) => void
  onClose: () => void
}

export function SwapDialog({ slot, incoming, choices, onChoose, onClose }: Props) {
  const day = slot === 'today' ? 'Today' : 'Tomorrow'
  return (
    <Dialog title={incoming ? `${day} is full` : `${day} has more than 3`} onClose={onClose}>
      <p className="dialog-text">
        {incoming ? (
          <>
            Which task should go back to Inbox to make room for{' '}
            <strong>{incoming.title}</strong>?
          </>
        ) : (
          'Which task should go back to Inbox?'
        )}
      </p>
      <div className="choices">
        {choices.map((task) => (
          <button type="button" key={task.id} onClick={() => onChoose(task)}>
            {task.title}
          </button>
        ))}
      </div>
      <button type="button" className="quiet" onClick={onClose}>
        Cancel
      </button>
    </Dialog>
  )
}
