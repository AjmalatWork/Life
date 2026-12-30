import { createContext, useContext } from 'react'
import type { StoreState } from '../data/store'
import type { DayString } from '../lib/dates'
import type { Op, Task } from '../lib/model'
import type { Slot } from '../lib/tasks'

export type Screen = 'today' | 'tomorrow' | 'inbox' | 'last-time'

export interface AppContext {
  state: StoreState
  today: DayString
  go: (screen: Screen) => void
  /** Apply changes and, when given a message, offer to undo them. */
  run: (ops: Op[], message?: string) => void
  notify: (message: string) => void
  /** Adds to a Top 3, asking what to swap out when it is full. */
  plan: (task: Task, slot: Slot) => void
  complete: (task: Task) => void
  reopen: (task: Task) => void
  sendToInbox: (task: Task) => void
  drop: (task: Task) => void
  remove: (task: Task) => void
  edit: (task: Task) => void
  /** Choose which task to send back when a day holds more than three. */
  trim: (slot: Slot) => void
}

export const Context = createContext<AppContext | null>(null)

export function useApp(): AppContext {
  const app = useContext(Context)
  if (!app) throw new Error('useApp must be used inside <App>')
  return app
}
