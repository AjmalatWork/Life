import { ArrowDown, ArrowUp, Ellipsis, Plus } from 'lucide-react'
import { useState } from 'react'
import { agoLabel } from '../lib/dates'
import type { Tracker } from '../lib/model'
import { activeTrackers, logDays, moveTracker } from '../lib/trackers'
import { useApp } from '../ui/app-context'
import { Header } from '../ui/Header'
import { iconFor } from '../ui/icons'
import { TrackerDialog } from '../ui/TrackerDialog'

export function LastTime() {
  const { state, today, run, notify } = useApp()
  const [reordering, setReordering] = useState(false)
  const [editing, setEditing] = useState<Tracker | 'new' | null>(null)
  const trackers = activeTrackers(state.trackers)
  const showReorder = trackers.length > 1

  const log = (tracker: Tracker, latest: string | null) => {
    // One log per day, so a second tap has nothing to add.
    if (latest !== null && latest >= today) notify(`${tracker.name} is already logged today`)
    else run([{ type: 'log.put', trackerId: tracker.id, day: today }], `${tracker.name} logged`)
  }

  return (
    <>
      <Header
        title="Last time"
        action={
          showReorder && (
            <button type="button" className="quiet" onClick={() => setReordering(!reordering)}>
              {reordering ? 'Finish' : 'Reorder'}
            </button>
          )
        }
      />
      {reordering && showReorder ? (
        <ul className="list">
          {trackers.map((tracker, i) => {
            const Icon = iconFor(tracker.icon)
            return (
              <li className="reorder" key={tracker.id}>
                <Icon aria-hidden />
                <span>{tracker.name}</span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${tracker.name} up`}
                  disabled={i === 0}
                  onClick={() => run(moveTracker(trackers, tracker.id, -1))}
                >
                  <ArrowUp aria-hidden />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Move ${tracker.name} down`}
                  disabled={i === trackers.length - 1}
                  onClick={() => run(moveTracker(trackers, tracker.id, 1))}
                >
                  <ArrowDown aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <>
          {trackers.length === 0 && (
            <p className="empty">No tiles yet. Add something you want to remember doing.</p>
          )}
          <ul className="tiles">
            {trackers.map((tracker) => {
              const Icon = iconFor(tracker.icon)
              const latest = logDays(state.logs, tracker.id)[0] ?? null
              return (
                <li className="tile" key={tracker.id}>
                  <button type="button" className="tile-log" onClick={() => log(tracker, latest)}>
                    <Icon aria-hidden />
                    <span className="tile-name">{tracker.name}</span>
                    <span className="tile-ago">{agoLabel(latest, today)}</span>
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Edit ${tracker.name}`}
                    onClick={() => setEditing(tracker)}
                  >
                    <Ellipsis aria-hidden />
                  </button>
                </li>
              )
            })}
            <li>
              <button type="button" className="tile-add" onClick={() => setEditing('new')}>
                <Plus aria-hidden />
                Add tile
              </button>
            </li>
          </ul>
        </>
      )}
      {editing && (
        <TrackerDialog
          tracker={editing === 'new' ? null : editing}
          nextOrder={Math.max(-1, ...trackers.map((t) => t.order)) + 1}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
