// components/calendar/CalendarItemModal.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FormModal } from '@/design-system/FormModal'
import { DeleteConfirmModal } from '@/design-system/DeleteConfirmModal'
import { getCalendarRepository, type CalendarItemPatch } from '@/lib/calendar-repository'
import { getDailyRepository } from '@/lib/today/daily-repository'
import { useNoteContext } from '@/lib/note-context'
import { parseTime } from '@/lib/day'
import type { DisplayCalendarItem } from '@/lib/calendar-aggregator'
import modalStyles from '@/design-system/Modal.module.css'

interface CalendarItemModalProps {
  item:    DisplayCalendarItem
  onClose: () => void
}

export function CalendarItemModal({ item, onClose }: CalendarItemModalProps) {
  const router = useRouter()
  const { dispatch } = useNoteContext()

  const [date,       setDate]       = useState(item.date)
  const [startTime,  setStartTime]  = useState(item.startTime ?? '')
  const [endTime,    setEndTime]    = useState(item.endTime   ?? '')
  const [notes,      setNotes]      = useState(item.notes     ?? '')
  const [timeError,  setTimeError]  = useState<string | null>(null)
  const [confirmDel, setConfirmDel] = useState(false)

  function validate(): boolean {
    if (startTime && endTime) {
      const s = parseTime(startTime)
      const e = parseTime(endTime)
      if (s !== null && e !== null && e < s) {
        setTimeError("L'orario di fine non può precedere quello di inizio.")
        return false
      }
    }
    setTimeError(null)
    return true
  }

  function handleSave() {
    if (!validate()) return
    const calDate  = date || undefined
    const start    = startTime || undefined
    const end      = endTime   || undefined
    const noteText = notes     || undefined

    if (item.source === 'calendar') {
      const patch: CalendarItemPatch = {
        date:   calDate!,
        time:   start,
        detail: end ? { timeEnd: end } : undefined,
        note:   noteText,
      }
      getCalendarRepository().updateItem(item.originId, patch)
    } else if (item.source === 'today') {
      getDailyRepository().updateTask(item.originId, {
        calendarDate:  calDate,
        startTime:     start,
        endTime:       end,
        calendarNotes: noteText,
      })
    } else {
      dispatch({ type: 'UPDATE_NOTE', payload: {
        id:        item.originId,
        dueDate:   calDate,
        startTime: start,
        endTime:   end,
      }})
    }
    onClose()
  }

  function handleRemoveFromCalendar() {
    if (item.source === 'calendar') {
      getCalendarRepository().deleteItem(item.originId)
    } else if (item.source === 'today') {
      getDailyRepository().updateTask(item.originId, {
        calendarDate:  undefined,
        startTime:     undefined,
        endTime:       undefined,
        allDay:        undefined,
        calendarNotes: undefined,
      })
    } else {
      dispatch({ type: 'UPDATE_NOTE', payload: {
        id:        item.originId,
        dueDate:   undefined,
        startTime: undefined,
        endTime:   undefined,
        allDay:    undefined,
      }})
    }
    onClose()
  }

  function handleDelete() {
    if (item.source === 'calendar') {
      getCalendarRepository().deleteItem(item.originId)
    } else if (item.source === 'today') {
      getDailyRepository().deleteTask(item.originId)
    } else {
      dispatch({ type: 'DELETE_NOTE', payload: { id: item.originId } })
    }
    onClose()
  }

  if (confirmDel) {
    return (
      <DeleteConfirmModal
        title="Eliminare questo elemento?"
        chip={item.title.slice(0, 40)}
        body="L'elemento verrà eliminato definitivamente dalla sua sezione."
        confirmLabel="Elimina"
        onConfirm={handleDelete}
        onClose={() => setConfirmDel(false)}
      />
    )
  }

  const modalTitle =
    item.source === 'today' ? 'Task nel Calendario' :
    item.source === 'board' ? 'Nota nel Calendario' :
    'Modifica evento'

  return (
    <FormModal
      title={modalTitle}
      confirmLabel="Salva"
      onConfirm={handleSave}
      onClose={onClose}
      confirmDisabled={!date}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <div className={modalStyles.fieldLabel}>Titolo</div>
          <div style={{ padding: '8px 0', fontWeight: 500, opacity: item.source !== 'calendar' ? 0.7 : 1 }}>
            {item.title}
          </div>
        </div>

        <div className={modalStyles.formRow}>
          <label htmlFor="cal-item-date" className={modalStyles.fieldLabel}>Data</label>
          <input
            id="cal-item-date"
            type="date"
            className={modalStyles.field}
            value={date}
            onChange={e => setDate(e.target.value)}
            required
            data-autofocus
          />
        </div>

        <div className={modalStyles.formRow}>
          <label htmlFor="cal-item-start" className={modalStyles.fieldLabel}>Inizio</label>
          <input
            id="cal-item-start"
            type="time"
            className={modalStyles.field}
            value={startTime}
            onChange={e => { setStartTime(e.target.value); setTimeError(null) }}
          />
        </div>
        <div className={modalStyles.formRow}>
          <label htmlFor="cal-item-end" className={modalStyles.fieldLabel}>Fine</label>
          <input
            id="cal-item-end"
            type="time"
            className={modalStyles.field}
            value={endTime}
            onChange={e => { setEndTime(e.target.value); setTimeError(null) }}
          />
        </div>
        {timeError && <p className={modalStyles.error} role="alert">{timeError}</p>}

        <div className={modalStyles.formRow}>
          <label htmlFor="cal-item-notes" className={modalStyles.fieldLabel}>Note</label>
          <textarea
            id="cal-item-notes"
            className={modalStyles.field}
            value={notes}
            rows={3}
            onChange={e => setNotes(e.target.value)}
          />
        </div>

        {item.source === 'today' && (
          <button type="button" className={modalStyles.cancelBtn}
                  onClick={() => { onClose(); router.push('/today') }}>
            Apri in Oggi →
          </button>
        )}
        {item.source === 'board' && (
          <button type="button" className={modalStyles.cancelBtn}
                  onClick={() => { onClose(); router.push(`/board/${item.originId}`) }}>
            Apri in Lavagna →
          </button>
        )}

        <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '12px' }}>
          {item.source !== 'calendar' && (
            <button type="button" className={modalStyles.cancelBtn}
                    onClick={handleRemoveFromCalendar}
                    style={{ flex: 1 }}>
              Rimuovi dal Calendario
            </button>
          )}
          <button type="button"
                  className={modalStyles.cancelBtn}
                  style={{ color: '#f87171', flex: 1 }}
                  onClick={() => setConfirmDel(true)}>
            Elimina
          </button>
        </div>
      </div>
    </FormModal>
  )
}
