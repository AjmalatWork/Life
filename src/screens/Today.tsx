import { longDate, shortDate } from '../lib/dates'
import { TOP_LIMIT, viewTasks } from '../lib/tasks'
import { useApp } from '../ui/app-context'
import { Header } from '../ui/Header'
import { TaskRow } from '../ui/TaskRow'
import { TooMany } from '../ui/TooMany'

export function Today() {
  const { state, today, go, plan, sendToInbox, drop } = useApp()
  const view = viewTasks(state.tasks, today)
  const openCount = view.today.filter((t) => t.status === 'open').length
  const canChoose = openCount < TOP_LIMIT && view.inbox.length > 0

  return (
    <>
      <Header title="Today" note={longDate(today)} />
      <TooMany slot="today" count={openCount} />
      {view.today.length > 0 ? (
        <ul className="list">
          {view.today.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      ) : (
        <p className="empty">Nothing planned for today.</p>
      )}
      {canChoose && (
        <button type="button" className="quiet" onClick={() => go('inbox')}>
          Choose from Inbox
        </button>
      )}
      {view.leftOver.length > 0 && (
        <section>
          <h2>Left over</h2>
          <ul className="list">
            {view.leftOver.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                note={`From ${shortDate(task.plannedFor!)}`}
                footer={
                  <>
                    <button type="button" onClick={() => plan(task, 'today')}>
                      Keep today
                    </button>
                    <button type="button" onClick={() => sendToInbox(task)}>
                      Inbox
                    </button>
                    <button type="button" onClick={() => drop(task)}>
                      Drop
                    </button>
                  </>
                }
              />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
