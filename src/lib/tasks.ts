import { addDays, type DayString } from './dates'
import type { Op, Task } from './model'

export const TOP_LIMIT = 3

/** A finished or in-progress day's list, in the order tasks were added to it. */
const byOrder = (a: Task, b: Task) => a.order - b.order || a.createdAt - b.createdAt
const newestFirst = (a: Task, b: Task) => -byOrder(a, b)

const isOpen = (t: Task) => t.status === 'open'

/**
 * Midnight rollover is only this function: where a task appears follows from
 * its planned day and today's date. Nothing is written when the day changes,
 * so a week away or two devices open at once cannot get it wrong.
 */
export function viewTasks(tasks: Task[], today: DayString) {
  const planned = tasks.filter((t) => t.plannedFor !== null)
  return {
    /** Today's tasks, including the ones already done. */
    today: planned.filter((t) => t.plannedFor === today && t.status !== 'dropped').sort(byOrder),
    /**
     * Anything after today. Normally that is only tomorrow, but flying west
     * can briefly leave a task two days ahead, and it must stay visible.
     */
    tomorrow: planned.filter((t) => isOpen(t) && t.plannedFor! > today).sort(byOrder),
    leftOver: planned
      .filter((t) => isOpen(t) && t.plannedFor! < today)
      .sort((a, b) => b.plannedFor!.localeCompare(a.plannedFor!) || byOrder(a, b)),
    inbox: tasks.filter((t) => isOpen(t) && t.plannedFor === null).sort(newestFirst),
  }
}

export type Slot = 'today' | 'tomorrow'

/** The open tasks taking up places in a Top 3. Done tasks free theirs. */
export function slotTasks(tasks: Task[], slot: Slot, today: DayString): Task[] {
  return viewTasks(tasks, today)[slot].filter(isOpen)
}

export function isFull(tasks: Task[], slot: Slot, today: DayString, movingId?: string): boolean {
  return slotTasks(tasks, slot, today).filter((t) => t.id !== movingId).length >= TOP_LIMIT
}

export const slotDay = (slot: Slot, today: DayString) =>
  slot === 'today' ? today : addDays(today, 1)

export const toInbox = (id: string, now: number): Op => ({
  type: 'task.patch',
  id,
  fields: { plannedFor: null, order: now },
})

export type PlanResult = { ok: true; ops: Op[] } | { ok: false; choices: Task[] }

/**
 * Put a task in a Top 3, reopening it if it was done. If there is no room,
 * nothing changes and the caller gets the tasks that could be swapped out.
 */
export function planTask(
  tasks: Task[],
  id: string,
  slot: Slot,
  today: DayString,
  now: number,
  swapOutId?: string,
): PlanResult {
  const others = slotTasks(tasks, slot, today).filter((t) => t.id !== id)
  const swapping = others.some((t) => t.id === swapOutId)
  if (others.length >= TOP_LIMIT && !swapping) return { ok: false, choices: others }

  const task = tasks.find((t) => t.id === id)
  const ops: Op[] = []
  if (swapping) ops.push(toInbox(swapOutId!, now))
  ops.push({
    type: 'task.patch',
    id,
    fields: {
      plannedFor: slotDay(slot, today),
      // Reopening a task that is already on this day keeps its position.
      ...(task?.plannedFor === slotDay(slot, today) ? {} : { order: now }),
      ...(task && task.status !== 'open' ? { status: 'open', completedAt: null } : {}),
    },
  })
  return { ok: true, ops }
}

/**
 * Finishing something planned for a later day counts as done today. Otherwise
 * it would vanish now and reappear, already ticked, when that day came.
 */
export function completeTask(task: Task, today: DayString, now: number): Op {
  const early = task.plannedFor !== null && task.plannedFor > today
  return {
    type: 'task.patch',
    id: task.id,
    fields: {
      status: 'done',
      completedAt: now,
      ...(early ? { plannedFor: today, order: now } : {}),
    },
  }
}
