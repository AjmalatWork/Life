import { useEffect, useState } from 'react'
import { msUntilMidnight, toDay, type DayString } from './dates'

let offsetDays = 0
const listeners = new Set<() => void>()

export function now(): Date {
  const date = new Date()
  if (offsetDays) date.setDate(date.getDate() + offsetDays)
  return date
}

/** Preview only: pretend it is a later day. */
export function shiftDays(days: number) {
  offsetDays = days === 0 ? 0 : offsetDays + days
  listeners.forEach((listener) => listener())
}

/**
 * Today's local date, kept current. A timer fires at midnight; the minute check
 * covers laptops that slept through it and time zone changes; the visibility
 * and focus checks cover phones, where background timers are paused.
 */
export function useToday(): DayString {
  const [today, setToday] = useState(() => toDay(now()))
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const check = () => {
      setToday(toDay(now()))
      clearTimeout(timer)
      timer = setTimeout(check, Math.min(msUntilMidnight(now()) + 50, 60_000))
    }
    check()
    listeners.add(check)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', check)
    return () => {
      clearTimeout(timer)
      listeners.delete(check)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', check)
    }
  }, [])
  return today
}
