import { History, Inbox, Sun, Sunrise, WifiOff } from 'lucide-react'
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Store } from './data/store'
import { now, useToday } from './lib/clock'
import { invertOps, type Op, type Task } from './lib/model'
import { completeTask, planTask, slotTasks, toInbox, type Slot } from './lib/tasks'
import { InboxScreen } from './screens/Inbox'
import { LastTime } from './screens/LastTime'
import { Today } from './screens/Today'
import { Tomorrow } from './screens/Tomorrow'
import { Context, type AppContext, type Screen } from './ui/app-context'
import { Capture } from './ui/Capture'
import { SwapDialog } from './ui/SwapDialog'
import { TaskDialog } from './ui/TaskDialog'
import { Toasts, useToasts } from './ui/Toasts'

const SCREENS = [
  { id: 'today', label: 'Today', Icon: Sun },
  { id: 'tomorrow', label: 'Tomorrow', Icon: Sunrise },
  { id: 'inbox', label: 'Inbox', Icon: Inbox },
  { id: 'last-time', label: 'Last time', Icon: History },
] as const

const screenFromHash = (): Screen =>
  SCREENS.find((s) => `#${s.id}` === location.hash)?.id ?? 'today'

interface Props {
  store: Store
  online: boolean
  menu?: ReactNode
}

export function App({ store, online, menu }: Props) {
  const state = useSyncExternalStore(store.subscribe, store.getState)
  const today = useToday()
  const [screen, setScreen] = useState(screenFromHash)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [swap, setSwap] = useState<{ slot: Slot; incoming: Task | null } | null>(null)
  const { toasts, show, dismiss } = useToasts()

  const app = useMemo<AppContext>(() => {
    const run = (ops: Op[], message?: string) => {
      const inverse = invertOps(store.getState(), ops)
      store.commit(ops)
      if (message) show(message, () => store.commit(inverse))
    }
    const plan = (task: Task, slot: Slot) => {
      const result = planTask(store.getState().tasks, task.id, slot, today, now().getTime())
      if (!result.ok) setSwap({ slot, incoming: task })
      else run(result.ops, `Moved to ${slot}`)
    }
    return {
      state,
      today,
      run,
      notify: (message) => show(message),
      go: (next) => {
        if (next !== screenFromHash()) location.hash = next
        setScreen(next)
      },
      plan,
      complete: (task) => run([completeTask(task, today, now().getTime())], 'Done'),
      reopen: (task) => {
        const result = planTask(store.getState().tasks, task.id, 'today', today, now().getTime())
        if (!result.ok) setSwap({ slot: 'today', incoming: task })
        else run(result.ops)
      },
      sendToInbox: (task) => run([toInbox(task.id, now().getTime())], 'Moved to Inbox'),
      drop: (task) =>
        run([{ type: 'task.patch', id: task.id, fields: { status: 'dropped' } }], 'Dropped'),
      remove: (task) => run([{ type: 'task.delete', id: task.id }], 'Deleted'),
      edit: (task) => setEditingId(task.id),
      trim: (slot) => setSwap({ slot, incoming: null }),
    }
  }, [store, state, today, show])
  const { go } = app

  useEffect(() => {
    const onHash = () => setScreen(screenFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing) return
      const target = e.target as HTMLElement
      if (target.isContentEditable || target.matches('input, textarea, select')) return
      if (document.querySelector('dialog[open]')) return
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        document.getElementById('capture')?.focus()
      }
      const next = /^[1-4]$/.test(e.key) ? SCREENS[Number(e.key) - 1] : undefined
      if (next) go(next.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  const capture = (title: string) => {
    const at = now().getTime()
    app.run([
      {
        type: 'task.put',
        task: {
          id: crypto.randomUUID(),
          title,
          status: 'open',
          plannedFor: null,
          order: at,
          createdAt: at,
          completedAt: null,
        },
      },
    ])
  }

  const chooseSwap = (out: Task) => {
    if (!swap) return
    const { slot, incoming } = swap
    setSwap(null)
    const at = now().getTime()
    if (!incoming) return app.sendToInbox(out)
    const result = planTask(store.getState().tasks, incoming.id, slot, today, at, out.id)
    if (result.ok) app.run(result.ops, `Swapped into ${slot}`)
  }

  const editing = state.tasks.find((t) => t.id === editingId)

  return (
    <Context.Provider value={app}>
      <div className="app">
        <nav aria-label="Screens">
          {SCREENS.map(({ id, label, Icon }, i) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={screen === id ? 'page' : undefined}
              aria-keyshortcuts={String(i + 1)}
              onClick={(e) => {
                e.preventDefault()
                go(id)
              }}
            >
              <Icon aria-hidden />
              <span>{label}</span>
              <kbd aria-hidden>{i + 1}</kbd>
            </a>
          ))}
        </nav>
        <div className="capture-area">
          <Toasts toasts={toasts} dismiss={dismiss} />
          <Capture disabled={state.status === 'error'} onSave={capture} />
        </div>
        <main key={screen}>
          {!online && (
            <p className="offline" role="status">
              <WifiOff aria-hidden /> Offline. Changes are saved on this device.
            </p>
          )}
          {state.status === 'loading' ? (
            <Loading />
          ) : state.status === 'error' ? (
            <div className="error" role="alert">
              <h1>Couldn’t load your data</h1>
              <p>Nothing has been lost. Check your connection, then try again.</p>
              <button type="button" className="primary" onClick={store.retry}>
                Try again
              </button>
            </div>
          ) : screen === 'today' ? (
            <Today />
          ) : screen === 'tomorrow' ? (
            <Tomorrow />
          ) : screen === 'inbox' ? (
            <InboxScreen menu={menu} />
          ) : (
            <LastTime />
          )}
        </main>
      </div>
      {editing && (
        <TaskDialog key={editing.id} task={editing} onClose={() => setEditingId(null)} />
      )}
      {swap && (
        <SwapDialog
          slot={swap.slot}
          incoming={swap.incoming}
          choices={slotTasks(state.tasks, swap.slot, today)}
          onChoose={chooseSwap}
          onClose={() => setSwap(null)}
        />
      )}
    </Context.Provider>
  )
}

/** Appears only if loading takes a moment, so a fast start never flickers. */
function Loading() {
  return (
    <div className="loading" role="status" aria-label="Loading">
      <i />
      <i />
      <i />
      <i />
    </div>
  )
}
