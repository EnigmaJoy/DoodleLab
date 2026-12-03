import { describe, expect, it } from 'vitest'
import { getAllScheduledDates } from './calendar-aggregator'
import type { CalendarItem } from './calendar-repository'
import type { Task } from './today/types'
import type { Note } from './note-types'

function calItem(date: string, endDate?: string): CalendarItem {
  return {
    id: `c-${date}`, date, endDate, kind: 'event', title: 'E',
    createdAt: new Date().toISOString(),
  }
}

function task(calendarDate: string): Task {
  return {
    id: `t-${calendarDate}`, day: calendarDate, calendarDate,
    title: 'T', status: 'open', priority: false, isFocus: false,
    archived: false, createdAt: 0, updatedAt: 0,
  }
}

function note(dueDate: string): Note {
  return {
    id: `n-${dueDate}`, content: '', color: 'yellow', rotation: 0,
    position: { xPct: 0, yPct: 0 }, stickers: [], pinned: false,
    createdAt: '', updatedAt: '', dueDate,
  }
}

describe('getAllScheduledDates', () => {
  it('returns empty set when nothing is scheduled', () => {
    expect(getAllScheduledDates([], [], [])).toEqual(new Set())
  })

  it('includes CalendarItem date', () => {
    const dates = getAllScheduledDates([calItem('2026-12-10')], [], [])
    expect(dates.has('2026-12-10')).toBe(true)
  })

  it('includes all days of a multi-day CalendarItem', () => {
    const dates = getAllScheduledDates([calItem('2026-12-10', '2026-12-12')], [], [])
    expect(dates.has('2026-12-10')).toBe(true)
    expect(dates.has('2026-12-11')).toBe(true)
    expect(dates.has('2026-12-12')).toBe(true)
    expect(dates.has('2026-12-13')).toBe(false)
  })

  it('includes Task calendarDate', () => {
    const dates = getAllScheduledDates([], [task('2026-12-15')], [])
    expect(dates.has('2026-12-15')).toBe(true)
  })

  it('excludes Task without calendarDate', () => {
    const t: Task = {
      id: 't1', day: '2026-12-15', title: 'T', status: 'open',
      priority: false, isFocus: false, archived: false, createdAt: 0, updatedAt: 0,
    }
    const dates = getAllScheduledDates([], [t], [])
    expect(dates.has('2026-12-15')).toBe(false)
  })

  it('includes Note dueDate', () => {
    const dates = getAllScheduledDates([], [], [note('2026-12-20')])
    expect(dates.has('2026-12-20')).toBe(true)
  })

  it('excludes Note without dueDate', () => {
    const n: Note = {
      id: 'n1', content: '', color: 'yellow', rotation: 0,
      position: { xPct: 0, yPct: 0 }, stickers: [], pinned: false,
      createdAt: '', updatedAt: '',
    }
    const dates = getAllScheduledDates([], [], [n])
    expect(dates.size).toBe(0)
  })

  it('combines all three sources without duplicates', () => {
    const dates = getAllScheduledDates(
      [calItem('2026-12-10')],
      [task('2026-12-10')],
      [note('2026-12-20')],
    )
    expect(dates.size).toBe(2)
    expect(dates.has('2026-12-10')).toBe(true)
    expect(dates.has('2026-12-20')).toBe(true)
  })
})
