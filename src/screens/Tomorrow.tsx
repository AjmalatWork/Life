import { Plus, X } from 'lucide-react'
import { addDays, longDate } from '../lib/dates'
import { TOP_LIMIT, viewTasks } from '../lib/tasks'
import { useApp } from '../ui/app-context'
import { Header } from '../ui/Header'
import { TaskRow } from '../ui/TaskRow'
import { TooMany } from '../ui/TooMany'

export function Tomorrow() {
  const { state, today, plan, sendToInbox } = useApp()
  const { tomorrow, inbox } = viewTasks(state.tasks, today)

  return (
    <>
      <Header title="Tomorrow" note={longDate(addDays(today, 1))} />
      <TooMany slot="tomorrow" count={tomorrow.length} />
      {tomorrow.length > 0 ? (
        <ul className="list">
          {tomorrow.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              actions={
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move to Inbox: ${task.title}`}
                  title="Move to Inbox"
                  onClick={() => sendToInbox(task)}
                >
                  <X aria-hidden />
                </button>
              }
            />
          ))}
        </ul>
      ) : (
        <p className="empty">Nothing picked for tomorrow. Choose up to {TOP_LIMIT}.</p>
      )}
      <section>
        <h2>Choose from Inbox</h2>
        {inbox.length > 0 ? (
          <ul className="list picks">
            {inbox.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  aria-label={`Add to tomorrow: ${task.title}`}
                  onClick={() => plan(task, 'tomorrow')}
                >
                  <Plus aria-hidden />
                  <span>{task.title}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Inbox is empty.</p>
        )}
      </section>
    </>
  )
}
