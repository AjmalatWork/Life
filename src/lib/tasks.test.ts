import { describe, expect, it } from 'vitest'
import { applyOps, invertOps, type Data, type Task } from './model'
import { completeTask, isFull, planTask, viewTasks } from './tasks'

const TODAY = '2026-12-30'
const TOMORROW = '2026-12-31'

let n = 0
const task = (id: string, plannedFor: string | null, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  status: 'open',
  plannedFor,
  order: n++,
  createdAt: n,
  completedAt: null,
  ...extra,
})
const data = (tasks: Task[]): Data => ({ tasks, trackers: [], logs: {} })
const ids = (tasks: Task[]) => tasks.map((t) => t.id)
const summary = (tasks: Task[], today: string) => {
  const v = viewTasks(tasks, today)
  return {
    today: ids(v.today),
    tomorrow: ids(v.tomorrow),
    leftOver: ids(v.leftOver),
    inbox: ids(v.inbox),
  }
}

describe('rollover', () => {
  const tasks = [
    task('a', TODAY),
    task('b', TODAY, { status: 'done', completedAt: 1 }),
    task('c', TOMORROW),
    task('i', null),
  ]

  it('shows each task in one place', () => {
    expect(summary(tasks, TODAY)).toEqual({
      today: ['a', 'b'],
      tomorrow: ['c'],
      leftOver: [],
      inbox: ['i'],
    })
  })

  it("turns tomorrow's picks into today's at midnight", () => {
    expect(summary(tasks, TOMORROW)).toEqual({
      today: ['c'],
      tomorrow: [],
      leftOver: ['a'],
      inbox: ['i'],
    })
  })

  it('keeps everything unfinished as left over after days away, newest day first', () => {
    expect(summary(tasks, '2027-01-08')).toEqual({
      today: [],
      tomorrow: [],
      leftOver: ['c', 'a'],
      inbox: ['i'],
    })
  })

  it('never shows dropped tasks', () => {
    const dropped = [task('x', TODAY, { status: 'dropped' }), task('y', null, { status: 'dropped' })]
    expect(Object.values(summary(dropped, TODAY)).flat()).toEqual([])
    expect(Object.values(summary(dropped, TOMORROW)).flat()).toEqual([])
  })

  it('still shows a task two days ahead after flying west', () => {
    expect(summary([task('a', '2027-01-01')], TODAY).tomorrow).toEqual(['a'])
  })
})

describe('the 3-task limit', () => {
  const full = [task('a', TODAY), task('b', TODAY), task('c', TODAY)]

  it('allows a third task and refuses a fourth without changing anything', () => {
    expect(planTask([...full.slice(1), task('x', null)], 'x', 'today', TODAY, 99).ok).toBe(true)
    const result = planTask([...full, task('x', null)], 'x', 'today', TODAY, 99)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(ids(result.choices)).toEqual(['a', 'b', 'c'])
  })

  it('swaps one task back to Inbox', () => {
    const tasks = [...full, task('x', null)]
    const result = planTask(tasks, 'x', 'today', TODAY, 99, 'b')
    if (!result.ok) throw new Error('expected a swap')
    expect(summary(applyOps(data(tasks), result.ops).tasks, TODAY)).toMatchObject({
      today: ['a', 'c', 'x'],
      inbox: ['b'],
    })
  })

  it('refuses a swap with a task that is no longer there', () => {
    expect(planTask([...full, task('x', null)], 'x', 'today', TODAY, 99, 'gone').ok).toBe(false)
  })

  it('applies to keeping a left over task', () => {
    const tasks = [...full, task('old', '2026-12-28')]
    expect(planTask(tasks, 'old', 'today', TODAY, 99).ok).toBe(false)
    expect(planTask(tasks, 'old', 'today', TODAY, 99, 'a').ok).toBe(true)
  })

  it('applies to tomorrow separately', () => {
    const tasks = [...full, task('x', null)]
    const result = planTask(tasks, 'x', 'tomorrow', TODAY, 99)
    if (!result.ok) throw new Error('expected room')
    expect(ids(viewTasks(applyOps(data(tasks), result.ops).tasks, TODAY).tomorrow)).toEqual(['x'])
  })

  it('does not count done tasks', () => {
    const tasks = [...full.slice(1), task('d', TODAY, { status: 'done' })]
    expect(isFull(tasks, 'today', TODAY)).toBe(false)
  })

  it('asks before reopening a done task on a full day', () => {
    const done = task('d', TODAY, { status: 'done', completedAt: 1 })
    expect(planTask([...full, done], 'd', 'today', TODAY, 99).ok).toBe(false)
    const result = planTask([...full.slice(1), done], 'd', 'today', TODAY, 99)
    if (!result.ok) throw new Error('expected room')
    const reopened = applyOps(data([done]), result.ops).tasks[0]
    expect(reopened).toMatchObject({ status: 'open', completedAt: null, order: done.order })
  })
})

describe('completing', () => {
  it("counts tomorrow's task as done today, so it does not reappear", () => {
    const tasks = [task('c', TOMORROW)]
    const after = applyOps(data(tasks), [completeTask(tasks[0]!, TODAY, 99)]).tasks
    expect(summary(after, TODAY).today).toEqual(['c'])
    expect(Object.values(summary(after, TOMORROW)).flat()).toEqual([])
  })
})

describe('undo', () => {
  it('restores a swap, a completion and a deletion exactly', () => {
    const tasks = [task('a', TODAY), task('b', TODAY), task('c', TODAY), task('x', null)]
    const before = data(tasks)
    const swap = planTask(tasks, 'x', 'today', TODAY, 99, 'b')
    if (!swap.ok) throw new Error('expected a swap')
    const changes = [
      swap.ops,
      [completeTask(tasks[0]!, TODAY, 99)],
      [{ type: 'task.delete' as const, id: 'a' }],
    ]
    for (const ops of changes) {
      const after = applyOps(applyOps(before, ops), invertOps(before, ops))
      const sort = (list: Task[]) => [...list].sort((p, q) => p.id.localeCompare(q.id))
      expect(sort(after.tasks)).toEqual(sort(tasks))
    }
  })

  it('leaves unrelated edits from another device alone', () => {
    const before = data([task('a', TODAY)])
    const ops = [completeTask(before.tasks[0]!, TODAY, 99)]
    const undo = invertOps(before, ops)
    const edited = applyOps(applyOps(before, ops), [
      { type: 'task.patch', id: 'a', fields: { title: 'Edited elsewhere' } },
    ])
    expect(applyOps(edited, undo).tasks[0]).toMatchObject({
      title: 'Edited elsewhere',
      status: 'open',
    })
  })
})
