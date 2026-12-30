import type { StoreState } from '../data/store'
import { STARTERS } from '../data/starters'
import { now } from '../lib/clock'
import { addDays, toDay } from '../lib/dates'
import type { Task, TaskStatus } from '../lib/model'

export function emptyState(): StoreState {
  return { status: 'ready', tasks: [], trackers: [], logs: {} }
}

export function sampleState(): StoreState {
  const today = toDay(now())
  const base = now().getTime() - 100_000
  let n = 0
  const task = (title: string, plannedOffset: number | null, status: TaskStatus = 'open'): Task => {
    const at = base + n * 1000
    return {
      id: `sample-${n++}`,
      title,
      status,
      plannedFor: plannedOffset === null ? null : addDays(today, plannedOffset),
      order: at,
      createdAt: at,
      completedAt: status === 'done' ? at : null,
    }
  }
  const days = [12, 3, 41, 0, null]
  return {
    status: 'ready',
    tasks: [
      task('Book the train home', 0),
      task('Reply to Sam about Sunday', 0),
      task('Pay the electricity bill', 0),
      task('Return library books', -1),
      task('Back up photos', -3),
      task('Finish the slides', 1),
      task('Renew passport', 1),
      task('Fix the bike brake', null),
      task('Look up a dentist nearby', null),
      task('Birthday present for Mum', null),
      task('Ask the landlord about the kitchen tap that drips at night', null),
      task('Try the new noodle place', null),
    ],
    trackers: STARTERS.map((s, order) => ({ ...s, order, createdAt: base, deletedAt: null })),
    logs: Object.fromEntries(
      STARTERS.map((s, i) => {
        const ago = days[i]
        return [s.id, ago == null ? [] : [addDays(today, -ago), addDays(today, -ago - 20)]]
      }),
    ),
  }
}
