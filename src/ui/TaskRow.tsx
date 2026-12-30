import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Task } from '../lib/model'
import { useApp } from './app-context'

interface Props {
  task: Task
  note?: string
  /** Buttons at the end of the row. */
  actions?: ReactNode
  /** Buttons on their own line, for rows with several choices. */
  footer?: ReactNode
}

export function TaskRow({ task, note, actions, footer }: Props) {
  const { complete, reopen, edit } = useApp()
  const done = task.status === 'done'
  return (
    <li className={done ? 'task done' : 'task'}>
      <div className="task-main">
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={`Done: ${task.title}`}
          className="check"
          onClick={() => (done ? reopen(task) : complete(task))}
        >
          <span>{done && <Check aria-hidden />}</span>
        </button>
        <button type="button" className="task-title" onClick={() => edit(task)}>
          <span>{task.title}</span>
          {note && <small>{note}</small>}
        </button>
        {actions}
      </div>
      {footer && <div className="task-footer">{footer}</div>}
    </li>
  )
}
