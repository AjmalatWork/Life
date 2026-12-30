import { Inbox, Sun, Sunrise, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Task } from '../lib/model'
import { useApp } from './app-context'
import { Dialog } from './Dialog'

export function TaskDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const { run, plan, sendToInbox, remove, today } = useApp()
  const [title, setTitle] = useState(task.title)
  const clean = title.trim()
  const open = task.status === 'open'

  /** Any choice in this dialog also keeps an edited title. */
  const finish = (then?: () => void) => {
    if (clean && clean !== task.title)
      run([{ type: 'task.patch', id: task.id, fields: { title: clean } }])
    onClose()
    then?.()
  }

  return (
    <Dialog title="Edit task" onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          finish()
        }}
      >
        <textarea
          data-autofocus
          aria-label="Task"
          value={title}
          rows={2}
          maxLength={500}
          enterKeyHint="done"
          onChange={(e) => setTitle(e.target.value.replace(/\n/g, ' '))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              if (clean) finish()
            }
          }}
        />
        <button type="submit" className="primary" disabled={!clean}>
          Save
        </button>
      </form>
      <div className="menu">
        {open && task.plannedFor !== today && (
          <button type="button" onClick={() => finish(() => plan(task, 'today'))}>
            <Sun aria-hidden /> Move to today
          </button>
        )}
        {open && !(task.plannedFor && task.plannedFor > today) && (
          <button type="button" onClick={() => finish(() => plan(task, 'tomorrow'))}>
            <Sunrise aria-hidden /> Move to tomorrow
          </button>
        )}
        {open && task.plannedFor && (
          <button type="button" onClick={() => finish(() => sendToInbox(task))}>
            <Inbox aria-hidden /> Move to Inbox
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onClose()
            remove(task)
          }}
        >
          <Trash2 aria-hidden /> Delete
        </button>
      </div>
    </Dialog>
  )
}
