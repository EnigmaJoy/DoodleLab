import { describe, expect, it } from 'vitest'
import { getDisplayItemsForDate } from './calendar-aggregator'
import type { CalendarItem } from './calendar-repository'
import type { Task } from './today/types'
import type { Note } from './note-types'

function makeCalItem(overrides: Partial<CalendarItem> = {}): CalendarItem {
  return {
    id: 'c1', date: '2026-12-10', kind: 'event', title: 'Cal Event',
    createdAt: new Date().toISOString(), ...overrides,
  }
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 't1', day: '2026-12-10', title: 'Task', status: 'open',
    priority: false, isFocus: false, archived: false,
    createdAt: 0, updatedAt: 0, ...overrides,
  }
}

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: 'n1', content: 'Note content', color: 'yellow',
    rotation: 0, position: { xPct: 0.5, yPct: 0.5 },
    stickers: [], pinned: false,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    ...overrides,
  }
}

describe('getDisplayItemsForDate', () => {
  it('returns empty array when nothing is scheduled', () => {
    const result = getDisplayItemsForDate('2026-12-10', [], [], [])
    expect(result).toEqual([])
  })

  it('includes CalendarItem on its date', () => {
    const result = getDisplayItemsForDate(
      '2026-12-10',
      [makeCalItem({ date: '2026-12-10' })],
      [], []
    )
    expect(result).toHaveLength(1)
    expect(result[0].source).toBe('calendar')
    expect(result[0].title).toBe('Cal Event')
  })

  it('includes multi-day CalendarItem on intermediate date', () => {
    const result = getDisplayItemsForDate(
      '2026-12-11',
      [makeCalItem({ date: '2026-12-10', endDate: '2026-12-12' })],
      [], []
    )
    expect(result).toHaveLength(1)
    expect(result[0].source).toBe('calendar')
  })

  it('excludes CalendarItem not on this date', () => {
    const result = getDisplayItemsForDate(
      '2026-12-15',
      [makeCalItem({ date: '2026-12-10' })],
      [], []
    )
    expect(result).toHaveLength(0)
  })

  it('includes Task with matching calendarDate', () => {
    const result = getDisplayItemsForDate(
      '2026-12-10',
      [],
      [makeTask({ calendarDate: '2026-12-10' })],
      []
    )
    expect(result).toHaveLength(1)
    expect(result[0].source).toBe('today')
    expect(result[0].title).toBe('Task')
    expect(result[0].originId).toBe('t1')
  })

  it('excludes Task without calendarDate', () => {
    const result = getDisplayItemsForDate(
      '2026-12-10',
      [],
      [makeTask()],
      []
    )
    expect(result).toHaveLength(0)
  })

  it('includes Note with matching dueDate', () => {
    const result = getDisplayItemsForDate(
      '2026-12-10',
      [], [],
      [makeNote({ dueDate: '2026-12-10' })]
    )
    expect(result).toHaveLength(1)
    expect(result[0].source).toBe('board')
    expect(result[0].title).toBe('Note content')
  })

  it('excludes Note without dueDate', () => {
    const result = getDisplayItemsForDate('2026-12-10', [], [], [makeNote()])
    expect(result).toHaveLength(0)
  })

  it('sorts items with startTime before items without', () => {
    const result = getDisplayItemsForDate(
      '2026-12-10',
      [],
      [
        makeTask({ id: 't-no-time', title: 'No time', calendarDate: '2026-12-10' }),
        makeTask({ id: 't-with-time', title: 'Has time', calendarDate: '2026-12-10', startTime: '09:00' }),
      ],
      []
    )
    expect(result[0].startTime).toBe('09:00')
    expect(result[1].startTime).toBeUndefined()
  })

  it('sorts items by startTime ascending', () => {
    const result = getDisplayItemsForDate(
      '2026-12-10',
      [
        makeCalItem({ id: 'c-late', title: 'Late', date: '2026-12-10', time: '14:00' }),
        makeCalItem({ id: 'c-early', title: 'Early', date: '2026-12-10', time: '09:00' }),
      ],
      [], []
    )
    expect(result[0].title).toBe('Early')
    expect(result[1].title).toBe('Late')
  })

  it('maps CalendarItem.time to startTime and detail.timeEnd to endTime', () => {
    const item = makeCalItem({
      time: '10:00',
      detail: { timeEnd: '11:00' },
    })
    const result = getDisplayItemsForDate('2026-12-10', [item], [], [])
    expect(result[0].startTime).toBe('10:00')
    expect(result[0].endTime).toBe('11:00')
  })

  it('maps Task done status to done field', () => {
    const result = getDisplayItemsForDate(
      '2026-12-10', [],
      [makeTask({ calendarDate: '2026-12-10', status: 'done' })],
      []
    )
    expect(result[0].done).toBe(true)
  })
})
