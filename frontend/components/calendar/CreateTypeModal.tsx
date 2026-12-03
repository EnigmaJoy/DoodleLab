// components/calendar/CreateTypeModal.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FormModal } from '@/design-system/FormModal'
import { getCalendarRepository } from '@/lib/calendar-repository'
import { parseTime } from '@/lib/day'
import type { DayKey } from '@/lib/day'
import modalStyles from '@/design-system/Modal.module.css'

type Step = 'choose' | 'create-event'

interface CreateTypeModalProps {
  date:    DayKey
  onClose: () => void
}

export function CreateTypeModal({ date, onClose }: CreateTypeModalProps) {
  const router = useRouter()
  const [step,       setStep]       = useState<Step>('choose')
  const [title,      setTitle]      = useState('')
  const [startTime,  setStartTime]  = useState('')
  const [endTime,    setEndTime]    = useState('')
  const [noteText,   setNoteText]   = useState('')
  const [timeError,  setTimeError]  = useState<string | null>(null)
  const [titleError, setTitleError] = useState<string | null>(null)

  function handleNavigateToday() {
    onClose()
    router.push(`/today?calendarDate=${date}`)
  }

  function handleNavigateBoard() {
    onClose()
    router.push(`/board?dueDate=${date}`)
  }

  function handleCreateEvent() {
    const trimmed = title.trim()
    if (!trimmed) { setTitleError('Il titolo è obbligatorio.'); return }
    if (startTime && endTime) {
      const s = parseTime(startTime)
      const e = parseTime(endTime)
      if (s !== null && e !== null && e < s) {
        setTimeError("L'orario di fine non può precedere quello di inizio.")
        return
      }
    }
    getCalendarRepository().addItem({
      date,
      kind:   'event',
      title:  trimmed,
      time:   startTime || undefined,
      note:   noteText  || undefined,
      detail: endTime ? { timeEnd: endTime } : undefined,
    })
    onClose()
  }

  if (step === 'choose') {
    return (
      <FormModal
        title={`Aggiungi per ${date}`}
        confirmLabel=""
        onConfirm={onClose}
        onClose={onClose}
        confirmDisabled={true}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingBottom: '8px' }}>
          <button
            type="button"
            className={modalStyles.actionItem}
            onClick={() => setStep('create-event')}
            data-autofocus
          >
            🗓 Evento nel Calendario
          </button>
          <button
            type="button"
            className={modalStyles.actionItem}
            onClick={handleNavigateToday}
          >
            ✅ Task in Oggi
          </button>
          <button
            type="button"
            className={modalStyles.actionItem}
            onClick={handleNavigateBoard}
          >
            📝 Nota nella Lavagna
          </button>
        </div>
      </FormModal>
    )
  }

  return (
    <FormModal
      title="Nuovo evento"
      confirmLabel="Aggiungi"
      onConfirm={handleCreateEvent}
      onClose={onClose}
      confirmDisabled={!title.trim()}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <label htmlFor="new-event-title" className={modalStyles.fieldLabel}>Titolo</label>
          <input
            id="new-event-title"
            type="text"
            className={modalStyles.field}
            value={title}
            placeholder="Titolo dell'evento"
            onChange={e => { setTitle(e.target.value); setTitleError(null) }}
            data-autofocus
            required
          />
          {titleError && <p className={modalStyles.error} role="alert">{titleError}</p>}
        </div>

        <div className={modalStyles.formRow}>
          <span className={modalStyles.fieldLabel}>Data</span>
          <span style={{ padding: '8px 0', opacity: 0.75 }}>{date}</span>
        </div>

        <div className={modalStyles.formRow}>
          <label htmlFor="new-event-start" className={modalStyles.fieldLabel}>Inizio</label>
          <input
            id="new-event-start"
            type="time"
            className={modalStyles.field}
            value={startTime}
            onChange={e => { setStartTime(e.target.value); setTimeError(null) }}
          />
        </div>

        <div className={modalStyles.formRow}>
          <label htmlFor="new-event-end" className={modalStyles.fieldLabel}>Fine</label>
          <input
            id="new-event-end"
            type="time"
            className={modalStyles.field}
            value={endTime}
            onChange={e => { setEndTime(e.target.value); setTimeError(null) }}
          />
        </div>
        {timeError && <p className={modalStyles.error} role="alert">{timeError}</p>}

        <div className={modalStyles.formRow}>
          <label htmlFor="new-event-notes" className={modalStyles.fieldLabel}>Note</label>
          <textarea
            id="new-event-notes"
            className={modalStyles.field}
            value={noteText}
            rows={2}
            onChange={e => setNoteText(e.target.value)}
          />
        </div>
      </div>
    </FormModal>
  )
}
