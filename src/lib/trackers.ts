import type { DayString } from './dates'
import type { Data, Op, Tracker } from './model'

export function activeTrackers(trackers: Tracker[]): Tracker[] {
  return trackers
    .filter((t) => t.deletedAt === null)
    .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
}

/** Newest first. */
export function logDays(logs: Data['logs'], trackerId: string): DayString[] {
  return [...(logs[trackerId] ?? [])].sort().reverse()
}

/** Replace a tile's latest date. `to` of null removes it, revealing the one before. */
export function correctLatest(
  trackerId: string,
  latest: DayString | null,
  to: DayString | null,
): Op[] {
  if (latest === to) return []
  const ops: Op[] = []
  if (latest !== null) ops.push({ type: 'log.delete', trackerId, day: latest })
  if (to !== null) ops.push({ type: 'log.put', trackerId, day: to })
  return ops
}

/** Swap a tile with its neighbour, renumbering so equal orders cannot get stuck. */
export function moveTracker(sorted: Tracker[], id: string, by: -1 | 1): Op[] {
  const from = sorted.findIndex((t) => t.id === id)
  const to = from + by
  if (from < 0 || to < 0 || to >= sorted.length) return []
  const next = [...sorted]
  ;[next[from], next[to]] = [next[to]!, next[from]!]
  return next.flatMap((t, order): Op[] =>
    t.order === order ? [] : [{ type: 'tracker.patch', id: t.id, fields: { order } }],
  )
}
