import { Sun, Sunrise } from 'lucide-react'
import type { ReactNode } from 'react'
import { viewTasks } from '../lib/tasks'
import { useApp } from '../ui/app-context'
import { Header } from '../ui/Header'
import { TaskRow } from '../ui/TaskRow'

export function InboxScreen({ menu }: { menu?: ReactNode }) {
  const { state, today, plan } = useApp()
  const { inbox } = viewTasks(state.tasks, today)
  const count = inbox.length === 1 ? '1 item' : `${inbox.length} items`

  return (
    <>
      <Header title="Inbox" note={inbox.length ? count : undefined} action={menu} />
      {inbox.length > 0 ? (
        <ul className="list">
          {inbox.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              actions={
                <>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move to today: ${task.title}`}
                    title="Today"
                    onClick={() => plan(task, 'today')}
                  >
                    <Sun aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move to tomorrow: ${task.title}`}
                    title="Tomorrow"
                    onClick={() => plan(task, 'tomorrow')}
                  >
                    <Sunrise aria-hidden />
                  </button>
                </>
              }
            />
          ))}
        </ul>
      ) : (
        <p className="empty">Inbox is empty. Anything you add lands here.</p>
      )}
    </>
  )
}
