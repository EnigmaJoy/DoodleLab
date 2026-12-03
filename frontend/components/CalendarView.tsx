// components/CalendarView.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AppHeader } from '@/design-system/AppHeader'
import { formatMonthYear, dateString } from '@/lib/calendar-utils'
import { useFocusReturn } from '@/lib/hooks/use-focus-return'
import { useCalendarNavigation } from '@/lib/hooks/use-calendar-navigation'
import { useCalendarOverlay } from '@/lib/hooks/use-calendar-overlay'
import { useCalendarDisplayItems, useAllDisplayItemsByDate } from '@/lib/hooks/use-calendar-display-items'
import { DayDetailPanel } from '@/components/calendar/DayDetailPanel'
import { CalendarItemModal } from '@/components/calendar/CalendarItemModal'
import { CreateTypeModal } from '@/components/calendar/CreateTypeModal'
import type { DisplayCalendarItem } from '@/lib/calendar-aggregator'

const DAY_HEADERS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']

export function CalendarView() {
  const router      = useRouter()
  const returnFocus = useFocusReturn()
  const nav         = useCalendarNavigation()
  const overlay     = useCalendarOverlay({ dayRefs: nav.dayRefs, returnFocus })

  const displayItems  = useCalendarDisplayItems(overlay.selectedDate)
  const itemsByDate   = useAllDisplayItemsByDate()

  const [editItem,   setEditItem]   = useState<DisplayCalendarItem | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  useEffect(() => {
    if (!nav.focusedDate || overlay.selectedDate !== null) return
    nav.dayRefs.current.get(nav.focusedDate)?.focus()
  }, [nav.focusedDate, overlay.selectedDate])

  function handleDayClick(ds: string) {
    overlay.openDay(ds)
    nav.setFocusedDate(ds)
  }

  function handleGoToToday() {
    nav.goToToday()
    overlay.clearOverlay()
  }

  return (
    <div className="calendar-screen">
      <AppHeader
        returnVariant="menu"
        onMenuOpen={() => router.replace('/?view=menu')}
        title={formatMonthYear(nav.year, nav.month)}
        titleLive={true}
        viewControl={{
          kind:    'stepper',
          label:   formatMonthYear(nav.year, nav.month),
          onPrev:  nav.handlePrev,
          onNext:  nav.handleNext,
          onToday: handleGoToToday,
        }}
      />

      <div className="cal-body">
        <section className="cal-grid-section" aria-label="Griglia del calendario">
          <div className="cal-day-headers" role="row" aria-hidden="true">
            {DAY_HEADERS.map(d => (
              <div key={d} className="cal-day-header">{d}</div>
            ))}
          </div>

          <div
            className="cal-grid"
            role="grid"
            aria-label={formatMonthYear(nav.year, nav.month)}
            onKeyDown={e => nav.handleGridKeyDown(e, overlay.selectedDate, handleDayClick)}
          >
            {nav.cells.map((day, idx) => {
              if (day === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    role="gridcell"
                    aria-hidden="true"
                    className="cal-cell cal-cell--empty"
                  />
                )
              }

              const ds         = dateString(nav.year, nav.month, day)
              const isToday    = ds === nav.today
              const isSelected = ds === overlay.selectedDate
              const isFocusTab = nav.focusedDate ? ds === nav.focusedDate : isToday
              const cellItems  = itemsByDate.get(ds) ?? []
              const hasItems   = cellItems.length > 0

              const btnClass = [
                'cal-cell',
                isToday    && 'cal-cell--today',
                isSelected && 'cal-cell--selected',
              ].filter(Boolean).join(' ')

              return (
                <div key={ds} role="gridcell">
                  <button
                    ref={el => {
                      if (el) nav.dayRefs.current.set(ds, el)
                      else    nav.dayRefs.current.delete(ds)
                    }}
                    type="button"
                    className={btnClass}
                    onClick={() => handleDayClick(ds)}
                    tabIndex={isFocusTab ? 0 : -1}
                    aria-label={[
                      `${day} ${formatMonthYear(nav.year, nav.month)}`,
                      isToday  ? 'oggi'      : null,
                      hasItems ? 'ha eventi' : null,
                    ].filter(Boolean).join(', ')}
                    aria-current={isToday    ? 'date'  : undefined}
                    aria-pressed={isSelected ? true    : undefined}
                  >
                    <span className="cal-day-number">{day}</span>
                    {cellItems.slice(0, 2).map(item => (
                      <span
                        key={item.id}
                        className={[
                          'cal-item-chip',
                          item.source === 'calendar' ? 'cal-item-chip--event'
                            : item.source === 'today' ? 'cal-item-chip--task'
                            : 'cal-item-chip--note',
                        ].join(' ')}
                        aria-hidden="true"
                      >
                        {item.title}
                      </span>
                    ))}
                    {cellItems.length > 2 && (
                      <span className="cal-more" aria-hidden="true">
                        +{cellItems.length - 2}
                      </span>
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {overlay.selectedDate !== null && (
        <div
          className="cal-overlay-backdrop"
          onClick={overlay.handleBackdropClick}
          aria-label="Sfondo overlay, clicca per chiudere"
        >
          <div className="cal-overlay-panels" onClick={e => e.stopPropagation()}>
            <DayDetailPanel
              date={overlay.selectedDate}
              items={displayItems}
              onItemClick={item => setEditItem(item)}
              onAdd={() => setShowCreate(true)}
              onClose={overlay.closeOverlay}
              panelRef={overlay.timelinePanelRef}
              closeRef={overlay.overlayCloseRef}
            />
          </div>
        </div>
      )}

      {editItem && (
        <CalendarItemModal
          item={editItem}
          onClose={() => setEditItem(null)}
        />
      )}

      {showCreate && overlay.selectedDate && (
        <CreateTypeModal
          date={overlay.selectedDate}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  )
}
