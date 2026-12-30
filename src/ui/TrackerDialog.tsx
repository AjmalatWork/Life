import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { fullDate, isDay } from '../lib/dates'
import type { Op, Tracker } from '../lib/model'
import { correctLatest, logDays } from '../lib/trackers'
import { useApp } from './app-context'
import { Dialog } from './Dialog'
import { ICONS } from './icons'

interface Props {
  /** Null when adding a new tile. */
  tracker: Tracker | null
  nextOrder: number
  onClose: () => void
}

export function TrackerDialog({ tracker, nextOrder, onClose }: Props) {
  const { state, today, run } = useApp()
  const [latest = null, previous = null] = tracker ? logDays(state.logs, tracker.id) : []
  const [name, setName] = useState(tracker?.name ?? '')
  const [icon, setIcon] = useState(tracker?.icon ?? 'circle')
  const [day, setDay] = useState(latest ?? '')
  const clean = name.trim()
  const validDay = day === '' || (isDay(day) && (day <= today || day === latest))

  const save = () => {
    if (!clean || !validDay) return
    const id = tracker?.id ?? crypto.randomUUID()
    const ops: Op[] = []
    if (!tracker) {
      ops.push({
        type: 'tracker.put',
        tracker: { id, name: clean, icon, order: nextOrder, createdAt: Date.now(), deletedAt: null },
      })
    } else if (clean !== tracker.name || icon !== tracker.icon) {
      ops.push({ type: 'tracker.patch', id, fields: { name: clean, icon } })
    }
    const dateOps = correctLatest(id, latest, day || null)
    ops.push(...dateOps)
    if (ops.length) run(ops, tracker && dateOps.length ? `${clean} date changed` : undefined)
    onClose()
  }

  return (
    <Dialog title={tracker ? 'Edit tile' : 'New tile'} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <label>
          Name
          <input
            data-autofocus={tracker ? '' : 'always'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            autoComplete="off"
            enterKeyHint="done"
          />
        </label>
        <div>
          <label htmlFor="last-done">Last done</label>
          <div className="date-row">
            <input
              id="last-done"
              type="date"
              value={day}
              max={today}
              onChange={(e) => setDay(e.target.value)}
            />
            {day && (
              <button type="button" className="quiet" onClick={() => setDay('')}>
                Clear
              </button>
            )}
          </div>
          {!validDay && <p className="hint">Choose today or an earlier date.</p>}
          {validDay && previous && day < previous && (
            <p className="hint">
              The tile will show {fullDate(previous)}, the most recent date still logged.
            </p>
          )}
        </div>
        <fieldset>
          <legend>Icon</legend>
          <div className="icons">
            {Object.entries(ICONS).map(([key, Icon]) => (
              <label key={key} title={key}>
                <input
                  type="radio"
                  name="icon"
                  value={key}
                  aria-label={key}
                  checked={icon === key}
                  onChange={() => setIcon(key)}
                />
                <Icon aria-hidden />
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="primary" disabled={!clean || !validDay}>
          {tracker ? 'Save' : 'Add tile'}
        </button>
      </form>
      {tracker && (
        <div className="menu">
          <button
            type="button"
            onClick={() => {
              onClose()
              run(
                [{ type: 'tracker.patch', id: tracker.id, fields: { deletedAt: Date.now() } }],
                `${tracker.name} deleted`,
              )
            }}
          >
            <Trash2 aria-hidden /> Delete tile
          </button>
        </div>
      )}
    </Dialog>
  )
}
