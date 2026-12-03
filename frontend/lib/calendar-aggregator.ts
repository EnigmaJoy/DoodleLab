// lib/calendar-aggregator.ts
// Pure functions that merge CalendarItems, Tasks and Notes into a unified
// display list for the Calendar. No side-effects, no React imports.

import type { CalendarItem } from './calendar-repository'
import type { Task } from './today/types'
import type { Note } from './note-types'
import type { DayKey } from './day'

export interface DisplayCalendarItem {
  id:         string
  /** CalendarItem.title | Task.title | Note.content */
  title:      string
  date:       DayKey
  startTime?: string
  endTime?:   string
  allDay?:    boolean
  notes?:     string
  source:     'calendar' | 'today' | 'board'
  /** id in the native repository */
  originId:   string
  color?:     string
  done?:      boolean
}

export function getDisplayItemsForDate(
  date: DayKey,
  calendarItems: CalendarItem[],
  tasks: Task[],
  notes: Note[],
): DisplayCalendarItem[] {
  const result: DisplayCalendarItem[] = []

  // CalendarItems — include multi-day events
  for (const item of calendarItems) {
    const start = item.date
    const end   = item.endDate ?? item.date
    if (start <= date && date <= end) {
      result.push({
        id:         item.id,
        title:      item.title,
        date:       item.date,
        startTime:  item.time,
        endTime:    item.detail?.timeEnd,
        allDay:     !item.time,
        notes:      item.note ?? item.detail?.note,
        source:     'calendar',
        originId:   item.id,
        color:      item.color,
      })
    }
  }

  // Tasks
  for (const task of tasks) {
    if (task.calendarDate === date) {
      result.push({
        id:         task.id,
        title:      task.title,
        date:       task.calendarDate,
        startTime:  task.startTime,
        endTime:    task.endTime,
        allDay:     task.allDay,
        notes:      task.calendarNotes,
        source:     'today',
        originId:   task.id,
        done:       task.status === 'done',
      })
    }
  }

  // Notes
  for (const note of notes) {
    if (note.dueDate === date) {
      result.push({
        id:         note.id,
        title:      note.content || '(nota senza testo)',
        date:       note.dueDate,
        startTime:  note.startTime,
        endTime:    note.endTime,
        allDay:     note.allDay,
        source:     'board',
        originId:   note.id,
        color:      note.color,
      })
    }
  }

  // Sort: items with startTime first (ascending), then no-time items
  return result.sort((a, b) => {
    if (a.startTime && b.startTime) return a.startTime.localeCompare(b.startTime)
    if (a.startTime)  return -1
    if (b.startTime)  return 1
    return 0
  })
}

export function getAllDisplayItemsByDate(
  calendarItems: CalendarItem[],
  tasks: Task[],
  notes: Note[],
): Map<DayKey, DisplayCalendarItem[]> {
  const map = new Map<DayKey, DisplayCalendarItem[]>()

  function push(date: DayKey, item: DisplayCalendarItem) {
    const list = map.get(date)
    if (list) list.push(item)
    else       map.set(date, [item])
  }

  for (const item of calendarItems) {
    const start = item.date
    const end   = item.endDate ?? item.date
    const display: DisplayCalendarItem = {
      id:         item.id,
      title:      item.title,
      date:       item.date,
      startTime:  item.time,
      endTime:    item.detail?.timeEnd,
      allDay:     !item.time,
      notes:      item.note ?? item.detail?.note,
      source:     'calendar',
      originId:   item.id,
      color:      item.color,
    }
    if (start === end) {
      push(start, display)
    } else {
      let current = start
      while (current <= end) {
        push(current, { ...display, date: current })
        const [y, m, d] = current.split('-').map(Number)
        const next = new Date(y, m - 1, d + 1)
        current = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
      }
    }
  }

  for (const task of tasks) {
    if (task.calendarDate) {
      push(task.calendarDate, {
        id:         task.id,
        title:      task.title,
        date:       task.calendarDate,
        startTime:  task.startTime,
        endTime:    task.endTime,
        allDay:     task.allDay,
        notes:      task.calendarNotes,
        source:     'today',
        originId:   task.id,
        done:       task.status === 'done',
      })
    }
  }

  for (const note of notes) {
    if (note.dueDate) {
      push(note.dueDate as DayKey, {
        id:         note.id,
        title:      note.content || '(nota senza testo)',
        date:       note.dueDate as DayKey,
        startTime:  note.startTime,
        endTime:    note.endTime,
        allDay:     note.allDay,
        source:     'board',
        originId:   note.id,
        color:      note.color,
      })
    }
  }

  return map
}

export function getAllScheduledDates(
  calendarItems: CalendarItem[],
  tasks: Task[],
  notes: Note[],
): Set<DayKey> {
  const dates = new Set<DayKey>()

  for (const item of calendarItems) {
    const start = item.date
    const end   = item.endDate ?? item.date
    if (start === end) {
      dates.add(start)
    } else {
      let current = start
      while (current <= end) {
        dates.add(current)
        const [y, m, d] = current.split('-').map(Number)
        const next = new Date(y, m - 1, d + 1) // local time
        current = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
      }
    }
  }

  for (const task of tasks) {
    if (task.calendarDate) dates.add(task.calendarDate)
  }

  for (const note of notes) {
    if (note.dueDate) dates.add(note.dueDate as DayKey)
  }

  return dates
}
