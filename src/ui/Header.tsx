import type { ReactNode } from 'react'

export function Header({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return (
    <header className="screen-head">
      <div>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {action}
    </header>
  )
}
