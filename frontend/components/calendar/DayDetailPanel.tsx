// components/calendar/DayDetailPanel.tsx
'use client'

import React from 'react'
import { getDayNameFull, formatDayShort } from '@/lib/calendar-utils'
import type { DisplayCalendarItem } from '@/lib/calendar-aggregator'
import { CloseIcon } from './icons'
import styles from './DayDetailPanel.module.css'

interface DayDetailPanelProps {
  date:          string
  items:         DisplayCalendarItem[]
  onItemClick:   (item: DisplayCalendarItem) => void
  onAdd:         () => void
  onClose:       () => void
  panelRef?:     React.RefObject<HTMLDivElement | null>
  closeRef?:     React.RefObject<HTMLButtonElement | null>
}

export function DayDetailPanel({
  date, items, onItemClick, onAdd, onClose, panelRef, closeRef,
}: DayDetailPanelProps) {
  const dayName  = getDayNameFull(date)
  const dayShort = formatDayShort(date)

  const timed  = items.filter(i => i.startTime)
  const allDay = items.filter(i => !i.startTime)
  const isEmpty = items.length === 0

  return (
    <div
      ref={panelRef}
      className={`cal-timeline-panel ${styles.panel}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Dettaglio ${dayShort}`}
    >
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.dayName}>{dayName}</div>
          <div className={styles.dayDate}>{dayShort}</div>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.addBtn}
            onClick={onAdd}
            aria-label="Aggiungi elemento per questo giorno"
          >
            + Aggiungi
          </button>
          <button
            ref={closeRef}
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Chiudi pannello"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      <div className={styles.body}>
        {isEmpty ? (
          <p className={styles.empty}>
            Nessun elemento pianificato.<br />
            Premi Aggiungi per iniziare.
          </p>
        ) : (
          <>
            {timed.length > 0 && (
              <>
                <div className={styles.sectionLabel} aria-hidden="true">Con orario</div>
                {timed.map(item => (
                  <ItemRow key={item.id} item={item} onClick={() => onItemClick(item)} />
                ))}
              </>
            )}
            {allDay.length > 0 && (
              <>
                {timed.length > 0 && <hr className={styles.divider} aria-hidden="true" />}
                <div className={styles.sectionLabel} aria-hidden="true">Senza orario</div>
                {allDay.map(item => (
                  <ItemRow key={item.id} item={item} onClick={() => onItemClick(item)} />
                ))}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function ItemRow({ item, onClick }: { item: DisplayCalendarItem; onClick: () => void }) {
  const dotClass = [
    styles.itemDot,
    item.source === 'today' ? styles.itemDotToday : '',
    item.source === 'board' ? styles.itemDotBoard : '',
  ].filter(Boolean).join(' ')

  const sourceLabel = item.source === 'today' ? 'Oggi' : item.source === 'board' ? 'Lavagna' : null

  return (
    <button
      type="button"
      className={styles.item}
      onClick={onClick}
      aria-label={[
        item.title,
        item.startTime ? `ore ${item.startTime}` : null,
        item.done ? 'completato' : null,
        sourceLabel,
      ].filter(Boolean).join(', ')}
    >
      <span className={dotClass} aria-hidden="true" />
      <span className={styles.itemBody}>
        <span className={`${styles.itemTitle} ${item.done ? styles.itemTitleDone : ''}`}>
          {item.title}
        </span>
        {(item.startTime || sourceLabel) && (
          <span className={styles.itemMeta}>
            {item.startTime && <span>{item.startTime}{item.endTime ? `–${item.endTime}` : ''}</span>}
            {sourceLabel && <span className={styles.badge}>{sourceLabel}</span>}
          </span>
        )}
      </span>
    </button>
  )
}
