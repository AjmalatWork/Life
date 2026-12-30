import { describe, expect, it } from 'vitest'
import { applyOps, invertOps, type Data, type Op, type Tracker } from './model'
import { activeTrackers, correctLatest, logDays, moveTracker } from './trackers'

const tracker = (id: string, order: number): Tracker => ({
  id,
  name: id,
  icon: 'circle',
  order,
  createdAt: 1,
  deletedAt: null,
})
const data: Data = {
  tasks: [],
  trackers: [tracker('a', 0), tracker('b', 1), tracker('c', 2)],
  logs: { a: ['2026-12-01', '2026-12-20'] },
}

describe('trackers', () => {
  it('logs once per day, and undoing a repeat keeps the first log', () => {
    const ops: Op[] = [{ type: 'log.put', trackerId: 'a', day: '2026-12-20' }]
    expect(applyOps(data, ops).logs.a).toHaveLength(2)
    expect(invertOps(data, ops)).toEqual([])
  })

  it('corrects the latest date, and undo puts it back', () => {
    const ops = correctLatest('a', '2026-12-20', '2026-12-18')
    const after = applyOps(data, ops)
    expect(logDays(after.logs, 'a')).toEqual(['2026-12-18', '2026-12-01'])
    expect(logDays(applyOps(after, invertOps(data, ops)).logs, 'a')).toEqual([
      '2026-12-20',
      '2026-12-01',
    ])
  })

  it('reveals the previous date when the latest is removed', () => {
    const after = applyOps(data, correctLatest('a', '2026-12-20', null))
    expect(logDays(after.logs, 'a')[0]).toBe('2026-12-01')
  })

  it('reorders and stops at the ends', () => {
    const moved = applyOps(data, moveTracker(activeTrackers(data.trackers), 'c', -1))
    expect(activeTrackers(moved.trackers).map((t) => t.id)).toEqual(['a', 'c', 'b'])
    expect(moveTracker(data.trackers, 'a', -1)).toEqual([])
    expect(moveTracker(data.trackers, 'c', 1)).toEqual([])
  })
})
