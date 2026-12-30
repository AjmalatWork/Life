import { afterEach, describe, expect, it } from 'vitest'
import { addDays, agoLabel, daysBetween, isDay, msUntilMidnight, toDay } from './dates'

const originalZone = process.env.TZ
const inZone = (zone: string) => {
  process.env.TZ = zone
}
afterEach(() => {
  if (originalZone === undefined) delete process.env.TZ
  else process.env.TZ = originalZone
})

describe('toDay', () => {
  it('uses the device time zone, not UTC', () => {
    const instant = new Date('2026-12-31T20:00:00Z')
    inZone('Asia/Kolkata')
    expect(toDay(instant)).toBe('2027-01-01')
    inZone('America/New_York')
    expect(toDay(instant)).toBe('2026-12-31')
  })

  it('changes exactly at local midnight', () => {
    inZone('Asia/Kolkata')
    expect(toDay(new Date(2026, 11, 31, 23, 59, 59, 999))).toBe('2026-12-31')
    expect(toDay(new Date(2027, 0, 1, 0, 0, 0, 0))).toBe('2027-01-01')
  })
})

describe('calendar arithmetic', () => {
  it('crosses months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
  })

  it('is unaffected by daylight saving changes', () => {
    inZone('America/New_York')
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2)
    expect(daysBetween('2026-10-31', '2026-11-02')).toBe(2)
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08')
  })

  it('rejects dates that do not exist', () => {
    expect(isDay('2027-02-28')).toBe(true)
    expect(isDay('2027-02-30')).toBe(false)
    expect(isDay('2027-13-01')).toBe(false)
    expect(isDay('')).toBe(false)
  })
})

describe('msUntilMidnight', () => {
  const HOUR = 3_600_000
  it('handles 23- and 25-hour days', () => {
    inZone('America/New_York')
    expect(msUntilMidnight(new Date(2026, 5, 1))).toBe(24 * HOUR)
    expect(msUntilMidnight(new Date(2026, 2, 8))).toBe(23 * HOUR)
    expect(msUntilMidnight(new Date(2026, 10, 1))).toBe(25 * HOUR)
  })
})

describe('agoLabel', () => {
  it('counts calendar days, not 24-hour periods', () => {
    inZone('Asia/Kolkata')
    const late = toDay(new Date(2026, 11, 30, 23, 55))
    const early = toDay(new Date(2026, 11, 31, 0, 5))
    expect(agoLabel(late, early)).toBe('Yesterday')
  })

  it('covers every form', () => {
    expect(agoLabel(null, '2026-12-30')).toBe('Never')
    expect(agoLabel('2026-12-30', '2026-12-30')).toBe('Today')
    expect(agoLabel('2026-12-18', '2026-12-30')).toBe('12 days ago')
    expect(agoLabel('2026-12-31', '2026-12-30')).toBe('Today')
  })
})
