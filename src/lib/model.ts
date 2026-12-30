import type { DayString } from './dates'

export type TaskStatus = 'open' | 'done' | 'dropped'

export interface Task {
  id: string
  title: string
  status: TaskStatus
  /** Local calendar date, or null when the task is in the Inbox. */
  plannedFor: DayString | null
  order: number
  /** Epoch milliseconds. */
  createdAt: number
  completedAt: number | null
}

export interface Tracker {
  id: string
  name: string
  icon: string
  order: number
  createdAt: number
  /** Set instead of removing the document, so its logs are never orphaned. */
  deletedAt: number | null
}

export interface Data {
  tasks: Task[]
  trackers: Tracker[]
  /** Dates each tracker was done, by tracker id. In no particular order. */
  logs: Record<string, DayString[]>
}

/** Every change is a list of these, so a store only has to know how to apply them. */
export type Op =
  | { type: 'task.put'; task: Task }
  | { type: 'task.patch'; id: string; fields: Partial<Omit<Task, 'id'>> }
  | { type: 'task.delete'; id: string }
  | { type: 'tracker.put'; tracker: Tracker }
  | { type: 'tracker.patch'; id: string; fields: Partial<Omit<Tracker, 'id'>> }
  | { type: 'log.put'; trackerId: string; day: DayString }
  | { type: 'log.delete'; trackerId: string; day: DayString }

const patchById = <T extends { id: string }>(
  items: T[],
  id: string,
  fields: Partial<Omit<NoInfer<T>, 'id'>>,
): T[] =>
  items.map((item) => (item.id === id ? { ...item, ...fields } : item))

export function applyOp(data: Data, op: Op): Data {
  switch (op.type) {
    case 'task.put':
      return { ...data, tasks: [...data.tasks.filter((t) => t.id !== op.task.id), op.task] }
    case 'task.patch':
      return { ...data, tasks: patchById(data.tasks, op.id, op.fields) }
    case 'task.delete':
      return { ...data, tasks: data.tasks.filter((t) => t.id !== op.id) }
    case 'tracker.put':
      return {
        ...data,
        trackers: [...data.trackers.filter((t) => t.id !== op.tracker.id), op.tracker],
      }
    case 'tracker.patch':
      return { ...data, trackers: patchById(data.trackers, op.id, op.fields) }
    case 'log.put': {
      const days = data.logs[op.trackerId] ?? []
      if (days.includes(op.day)) return data
      return { ...data, logs: { ...data.logs, [op.trackerId]: [...days, op.day] } }
    }
    case 'log.delete': {
      const days = data.logs[op.trackerId] ?? []
      return { ...data, logs: { ...data.logs, [op.trackerId]: days.filter((d) => d !== op.day) } }
    }
  }
}

export const applyOps = (data: Data, ops: Op[]): Data => ops.reduce(applyOp, data)

function pick<T extends object>(source: T, fields: Partial<T>): Partial<T> {
  return Object.fromEntries(
    Object.keys(fields).map((key) => [key, source[key as keyof T]]),
  ) as Partial<T>
}

/**
 * The operations that undo `ops`, given the data they are about to be applied to.
 * Patches only restore the fields they touched, so undo never reverts an
 * unrelated change that arrived from another device in the meantime.
 */
export function invertOps(data: Data, ops: Op[]): Op[] {
  const inverse: Op[] = []
  let state = data
  for (const op of ops) {
    switch (op.type) {
      case 'task.put':
        inverse.unshift({ type: 'task.delete', id: op.task.id })
        break
      case 'task.patch': {
        const task = state.tasks.find((t) => t.id === op.id)
        if (task) inverse.unshift({ ...op, fields: pick<Omit<Task, 'id'>>(task, op.fields) })
        break
      }
      case 'task.delete': {
        const task = state.tasks.find((t) => t.id === op.id)
        if (task) inverse.unshift({ type: 'task.put', task })
        break
      }
      case 'tracker.put':
        inverse.unshift({
          type: 'tracker.patch',
          id: op.tracker.id,
          fields: { deletedAt: op.tracker.createdAt },
        })
        break
      case 'tracker.patch': {
        const tracker = state.trackers.find((t) => t.id === op.id)
        if (tracker)
          inverse.unshift({ ...op, fields: pick<Omit<Tracker, 'id'>>(tracker, op.fields) })
        break
      }
      case 'log.put':
        if (!state.logs[op.trackerId]?.includes(op.day))
          inverse.unshift({ ...op, type: 'log.delete' })
        break
      case 'log.delete':
        if (state.logs[op.trackerId]?.includes(op.day)) inverse.unshift({ ...op, type: 'log.put' })
        break
    }
    state = applyOp(state, op)
  }
  return inverse
}
