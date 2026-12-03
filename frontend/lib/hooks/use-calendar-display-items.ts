// lib/hooks/use-calendar-display-items.ts
'use client'

import { useSyncExternalStore } from 'react'
import { useNoteContext } from '../note-context'
import { getCalendarRepository } from '../calendar-repository'
import { getDailyRepository } from '../today/daily-repository'
import { getDisplayItemsForDate, getAllScheduledDates } from '../calendar-aggregator'
import type { DayKey } from '../day'
import type { DisplayCalendarItem } from '../calendar-aggregator'

/** Returns items for the given date, merged from all three sources. */
export function useCalendarDisplayItems(date: DayKey | null): DisplayCalendarItem[] {
  const calRepo   = getCalendarRepository()
  const dailyRepo = getDailyRepository()
  const { state: noteState } = useNoteContext()

  useSyncExternalStore(calRepo.subscribe,   calRepo.getVersion,   calRepo.getVersion)
  useSyncExternalStore(dailyRepo.subscribe, dailyRepo.getVersion, dailyRepo.getVersion)

  if (!date) return []

  return getDisplayItemsForDate(
    date,
    calRepo.getAllItems(),
    dailyRepo.getAllTasks(),
    noteState.notes,
  )
}

/** Returns the set of all dates that have at least one item from any source. */
export function useAllScheduledDates(): Set<DayKey> {
  const calRepo   = getCalendarRepository()
  const dailyRepo = getDailyRepository()
  const { state: noteState } = useNoteContext()

  useSyncExternalStore(calRepo.subscribe,   calRepo.getVersion,   calRepo.getVersion)
  useSyncExternalStore(dailyRepo.subscribe, dailyRepo.getVersion, dailyRepo.getVersion)

  return getAllScheduledDates(
    calRepo.getAllItems(),
    dailyRepo.getAllTasks(),
    noteState.notes,
  )
}
