/**
 * All planning uses local calendar dates written as YYYY-MM-DD.
 * They compare correctly as strings and never shift with the time zone.
 */
export type DayString = string

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

/** The calendar date of `date` in the device's time zone. */
export function toDay(date: Date): DayString {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Days since 1970-01-01, treating the string as a plain calendar date. */
function dayNumber(day: DayString): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return Date.UTC(y, m - 1, d) / 86_400_000
}

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const n = dayNumber(value)
  return !Number.isNaN(n) && new Date(n * 86_400_000).toISOString().slice(0, 10) === value
}

export function addDays(day: DayString, count: number): DayString {
  return new Date((dayNumber(day) + count) * 86_400_000).toISOString().slice(0, 10)
}

/** Whole calendar days from `from` to `to`. */
export function daysBetween(from: DayString, to: DayString): number {
  return dayNumber(to) - dayNumber(from)
}

export function agoLabel(day: DayString | null, today: DayString): string {
  if (day === null) return 'Never'
  const days = daysBetween(day, today)
  // A date can be "tomorrow" for a while after flying west.
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return `${days} days ago`
}

/** Milliseconds until the next local midnight. Correct on 23- and 25-hour days. */
export function msUntilMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}

function format(day: DayString, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(
    dayNumber(day) * 86_400_000,
  )
}

export const longDate = (day: DayString) =>
  format(day, { weekday: 'long', day: 'numeric', month: 'long' })

export const shortDate = (day: DayString) =>
  format(day, { weekday: 'short', day: 'numeric', month: 'short' })

export const fullDate = (day: DayString) =>
  format(day, { day: 'numeric', month: 'short', year: 'numeric' })
