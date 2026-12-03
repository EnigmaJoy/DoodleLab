// components/today/TaskDialogs.tsx
'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { getDailyRepository, type TaskResult } from '@/lib/today/daily-repository'
import {
  EMPTY_DRAFT, describeTaskError, draftFromTask, draftToInput, validateDraft, type TaskDraft,
} from '@/lib/today/task-form'
import type { Task } from '@/lib/today/types'
import { parseTime, type DayKey } from '@/lib/day'
import { useAnnounce, useModal, useRepository } from './shared'
import { TaskTimePicker } from './TaskTimePicker'
import {
  ArchiveIcon, ClockIcon, CloseIcon, PencilIcon, StarIcon, StarOutlineIcon, TrashIcon,
} from './icons'
import { IconButton } from '@/design-system/IconButton'
import modalStyles from '@/design-system/Modal.module.css'

// --- Shared form (create and edit) ------------------------------------------

interface TaskFormProps {
  initial:     TaskDraft
  submitLabel: string
  onSubmit:    (draft: TaskDraft) => TaskResult
  onDone:      (task: Task) => void
  onCancel:    () => void
}

function TaskForm({ initial, submitLabel, onSubmit, onDone, onCancel }: TaskFormProps) {
  const fieldId    = useId()
  const deadlineId = useId()
  const hintId     = useId()
  const errorId    = useId()
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const busy = useRef(false)

  function change(patch: Partial<TaskDraft>) {
    setDraft(d => ({ ...d, ...patch }))
    setError(null)
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy.current) return
    const invalid = validateDraft(draft)
    if (invalid) { setError(invalid); return }
    busy.current = true
    const result = onSubmit(draft)
    if (result.ok) { onDone(result.task); return }
    busy.current = false
    setError(describeTaskError(result.error))
  }

  return (
    <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <label htmlFor={fieldId} className="sr-only">Che cosa vuoi fare</label>
      <input
        id={fieldId}
        className={modalStyles.field}
        value={draft.title}
        autoFocus data-autofocus data-draft
        placeholder="Cosa vuoi fare?"
        autoComplete="off"
        required
        aria-invalid={error !== null && draft.title.trim() === ''}
        aria-describedby={errorId}
        onChange={e => change({ title: e.target.value })}
      />
      <div className={modalStyles.formRow}>
        <label htmlFor={deadlineId} className={modalStyles.fieldLabel}>Entro le</label>
        <TaskTimePicker
          value={draft.deadline}
          deadlineId={deadlineId}
          hintId={hintId}
          isDraft={draft.deadline !== initial.deadline}
          onChange={deadline => change({ deadline })}
        />
        <div className={modalStyles.switchRow}>
          <span className={modalStyles.switchLabel}>Priorità</span>
          <button
            type="button"
            role="switch"
            aria-checked={draft.priority}
            className={modalStyles.switchBtn}
            onClick={() => change({ priority: !draft.priority })}
          >
            <span className={modalStyles.switchThumb} />
          </button>
        </div>
        <span id={hintId} className="sr-only">
          Facoltativo. È una scadenza per l&apos;attività, non un appuntamento né un blocco in agenda.
        </span>
      </div>

      <p className={modalStyles.hint}>Orario e priorità sono facoltativi.</p>
      <p id={errorId} className={modalStyles.feedback} role="status">{error ?? ''}</p>
      <div className={modalStyles.footer}>
        <button type="button" className={modalStyles.cancelBtn} onClick={onCancel}>Annulla</button>
        <button type="submit" className={modalStyles.primaryBtn} disabled={draft.title.trim() === ''}>{submitLabel}</button>
      </div>
    </form>
  )
}

// --- Board 1: new task -------------------------------------------------------

export function NewTaskDialog({ day, onClose }: { day: DayKey; onClose: () => void }) {
  const ref      = useModal(onClose)
  const announce = useAnnounce()
  const titleId  = useId()
  const close    = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal="true"
      className={`${modalStyles.dialog} ${modalStyles.medium}`}
      aria-labelledby={titleId}
      onClick={e => { if (e.target === e.currentTarget) close() }}
    >
      <div className={modalStyles.card} onClick={e => e.stopPropagation()}>
        <div className={modalStyles.header}>
          <div className={modalStyles.headerText}>
            <h2 id={titleId} className={modalStyles.title}>Nuova attività</h2>
          </div>
          <IconButton label="Chiudi" icon={<CloseIcon />} onClick={close} />
        </div>
        <TaskForm
          initial={EMPTY_DRAFT}
          submitLabel="Aggiungi"
          onSubmit={draft => getDailyRepository().addTask(day, draftToInput(draft))}
          onDone={task => { announce(`Aggiunta a Da fare: ${task.title}`); close() }}
          onCancel={close}
        />
      </div>
    </dialog>
  )
}

// --- Boards 2 and 3: actions, edit, inline delete confirmation ---------------

type View = 'menu' | 'edit' | 'confirm-delete' | 'schedule-calendar'

interface TaskActionsDialogProps {
  taskId:  string
  onPlan:  (task: Task) => void
  onClose: () => void
}

export function TaskActionsDialog({ taskId, onPlan, onClose }: TaskActionsDialogProps) {
  const repo     = useRepository(getDailyRepository())
  const announce = useAnnounce()
  const ref      = useModal(onClose)
  const titleId  = useId()
  const descId   = useId()
  const [view,  setView]  = useState<View>('menu')
  const [error, setError] = useState<string | null>(null)
  const returnTo = useRef<string | null>(null)
  const bodyRef  = useRef<HTMLDivElement>(null)
  const busy     = useRef(false)
  const close    = () => ref.current?.close()

  useEffect(() => {
    const target = returnTo.current
    if (!target) return
    returnTo.current = null
    bodyRef.current?.querySelector<HTMLElement>(`[data-focus="${target}"]`)?.focus()
  }, [view])

  const lastTask = useRef<Task | null>(null)
  const current  = repo.getTask(taskId)
  if (current) lastTask.current = current
  const task = current ?? lastTask.current
  if (!task) return null
  const isDone = task.status === 'done'

  function go(next: View, focus: string | null) {
    setError(null)
    returnTo.current = focus
    setView(next)
  }

  function run(result: TaskResult, success: string, after: () => void) {
    if (!result.ok) {
      const message = describeTaskError(result.error)
      setError(message)
      announce(message)
      return
    }
    announce(success)
    after()
  }

  function togglePriority() {
    run(repo.updateTask(task!.id, { priority: !task!.priority }),
        task!.priority ? `Priorità tolta: ${task!.title}` : `Segnata come priorità: ${task!.title}`,
        () => setError(null))
  }

  function confirmDelete() {
    if (busy.current) return
    busy.current = true
    const result = repo.deleteTask(task!.id)
    if (!result.ok) busy.current = false
    run(result, `Eliminata: ${task!.title}`, close)
  }

  function archive() {
    run(repo.archiveTask(task!.id), `Archiviata: ${task!.title}. Non compare più in Oggi.`, close)
  }

  const confirming = view === 'confirm-delete'

  return (
    <dialog
      ref={ref}
      role={confirming ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      className={`${modalStyles.dialog} ${modalStyles.medium}`}
      aria-labelledby={confirming ? `${titleId}-q` : titleId}
      aria-describedby={confirming ? `${titleId}-detail` : descId}
      onClick={e => {
        if (e.target !== e.currentTarget) return
        const hasDraft = ref.current?.querySelector('[data-draft]') !== null
        if (!hasDraft) close()
      }}
      onKeyDown={e => {
        if (e.key !== 'Escape' || view === 'menu') return
        e.preventDefault()
        go('menu', view === 'edit' ? 'edit' : view === 'schedule-calendar' ? 'schedule-cal' : 'delete')
      }}
    >
      <div className={modalStyles.card} onClick={e => e.stopPropagation()}>
        {!confirming && (
          <div className={modalStyles.header}>
            <div className={modalStyles.headerText}>
              <h2 id={titleId} className={modalStyles.title}>
                {view === 'edit' ? 'Modifica attività' : view === 'schedule-calendar' ? 'Pianifica nel Calendario' : task.title}
              </h2>
              <p id={descId} className={modalStyles.meta}>
                {view !== 'edit' && task.deadline && <span>entro le {task.deadline}</span>}
                {view !== 'edit' && task.priority && <span> · Priorità</span>}
                {view !== 'edit' && isDone && <span> · Fatta</span>}
              </p>
            </div>
            <IconButton label="Chiudi" icon={<CloseIcon />} onClick={close} />
          </div>
        )}

        <div ref={bodyRef}>
          {view === 'menu' && (
            <div className={modalStyles.actionList} role="group" aria-label="Azioni dell'attività">
              {!task.isFocus && (
                <button type="button" className={modalStyles.actionItem}
                        data-focus="priority" onClick={togglePriority}>
                  <span className={modalStyles.actionIcon}>
                    {task.priority ? <StarOutlineIcon /> : <StarIcon />}
                  </span>
                  {task.priority ? 'Togli priorità' : 'Segna come priorità'}
                </button>
              )}
              <button type="button" className={modalStyles.actionItem}
                      data-focus="edit" onClick={() => go('edit', null)}>
                <span className={modalStyles.actionIcon}><PencilIcon /></span>
                Modifica
              </button>
              {!isDone && (
                <button type="button" className={modalStyles.actionItem}
                        onClick={() => onPlan(task)}>
                  <span className={modalStyles.actionIcon}><ClockIcon /></span>
                  Pianifica un blocco
                </button>
              )}
              <button type="button" className={modalStyles.actionItem}
                      data-focus="schedule-cal"
                      onClick={() => go('schedule-calendar', null)}>
                <span className={modalStyles.actionIcon}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                       stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
                       strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                </span>
                Pianifica nel Calendario
              </button>
              {isDone && (
                <button type="button" className={modalStyles.actionItem}
                        onClick={archive}>
                  <span className={modalStyles.actionIcon}><ArchiveIcon /></span>
                  Archivia
                </button>
              )}
              <button type="button"
                      className={`${modalStyles.actionItem} ${modalStyles.actionItemDanger}`}
                      data-focus="delete"
                      onClick={() => go('confirm-delete', 'cancel-delete')}>
                <span className={modalStyles.actionIcon}><TrashIcon /></span>
                Elimina
              </button>
            </div>
          )}

          {view === 'edit' && (
            <TaskForm
              initial={draftFromTask(task)}
              submitLabel="Salva"
              onSubmit={draft => repo.updateTask(task.id, draftToInput(draft))}
              onDone={saved => { announce(`Modifiche salvate: ${saved.title}`); go('menu', 'edit') }}
              onCancel={() => go('menu', 'edit')}
            />
          )}

          {view === 'schedule-calendar' && (
            <ScheduleCalendarForm
              task={task}
              onDone={() => { announce(`Pianificata nel Calendario: ${task.title}`); go('menu', 'schedule-cal') }}
              onCancel={() => go('menu', 'schedule-cal')}
            />
          )}

          {confirming && (
            <div className={modalStyles.deleteContent}>
              <div className={modalStyles.deleteIconWrap} aria-hidden="true">
                <TrashIcon size={22} />
              </div>
              <h2 id={`${titleId}-q`} className={modalStyles.title}>
                Eliminare &quot;{task.title}&quot;?
              </h2>
              <p id={`${titleId}-detail`} className={modalStyles.body}>
                L&apos;attività verrà tolta da Oggi ed eliminata: non si potrà recuperare.
                {repo.listTimeBlocks(task.day).some(b => b.taskId === task.id) &&
                  ' I blocchi di concentrazione pianificati restano nella giornata.'}
              </p>
              {error && <p className={modalStyles.error} role="alert">{error}</p>}
              <div className={modalStyles.footer}>
                <button type="button" className={modalStyles.cancelBtn}
                        data-focus="cancel-delete" onClick={() => go('menu', 'delete')}>
                  Annulla
                </button>
                <button type="button" className={modalStyles.dangerBtn}
                        onClick={confirmDelete}>
                  Sì, elimina
                </button>
              </div>
            </div>
          )}

          {view !== 'edit' && view !== 'schedule-calendar' && !confirming && (
            <p className={modalStyles.feedback} role="status">{error ?? ''}</p>
          )}
        </div>
      </div>
    </dialog>
  )
}

// --- Schedule task in Calendar -------------------------------------------

interface ScheduleCalendarFormProps {
  task:     Task
  onDone:   () => void
  onCancel: () => void
}

function ScheduleCalendarForm({ task, onDone, onCancel }: ScheduleCalendarFormProps) {
  const repo = getDailyRepository()
  const [calDate,  setCalDate]  = useState(task.calendarDate ?? '')
  const [start,    setStart]    = useState(task.startTime    ?? '')
  const [end,      setEnd]      = useState(task.endTime      ?? '')
  const [notes,    setNotes]    = useState(task.calendarNotes ?? '')
  const [timeErr,  setTimeErr]  = useState<string | null>(null)
  const [dateErr,  setDateErr]  = useState<string | null>(null)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!calDate) { setDateErr('Seleziona una data.'); return }
    if (start && end) {
      const s = parseTime(start)
      const en = parseTime(end)
      if (s !== null && en !== null && en < s) {
        setTimeErr("L'orario di fine non può precedere quello di inizio.")
        return
      }
    }
    repo.updateTask(task.id, {
      calendarDate:  calDate,
      startTime:     start || undefined,
      endTime:       end   || undefined,
      calendarNotes: notes || undefined,
    })
    onDone()
  }

  const hasDate = !!task.calendarDate

  function removeFromCalendar() {
    repo.updateTask(task.id, {
      calendarDate:  undefined,
      startTime:     undefined,
      endTime:       undefined,
      allDay:        undefined,
      calendarNotes: undefined,
    })
    onDone()
  }

  return (
    <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div className={modalStyles.formRow}>
        <label htmlFor="sched-date" className={modalStyles.fieldLabel}>Data nel Calendario</label>
        <input
          id="sched-date"
          type="date"
          className={modalStyles.field}
          value={calDate}
          onChange={e => { setCalDate(e.target.value); setDateErr(null) }}
          required
          data-autofocus
        />
        {dateErr && <p className={modalStyles.error} role="alert">{dateErr}</p>}
      </div>
      <div className={modalStyles.formRow}>
        <label htmlFor="sched-start" className={modalStyles.fieldLabel}>Inizio</label>
        <input
          id="sched-start"
          type="time"
          className={modalStyles.field}
          value={start}
          onChange={e => { setStart(e.target.value); setTimeErr(null) }}
        />
      </div>
      <div className={modalStyles.formRow}>
        <label htmlFor="sched-end" className={modalStyles.fieldLabel}>Fine</label>
        <input
          id="sched-end"
          type="time"
          className={modalStyles.field}
          value={end}
          onChange={e => { setEnd(e.target.value); setTimeErr(null) }}
        />
      </div>
      {timeErr && <p className={modalStyles.error} role="alert">{timeErr}</p>}
      <div className={modalStyles.formRow}>
        <label htmlFor="sched-notes" className={modalStyles.fieldLabel}>Note</label>
        <textarea
          id="sched-notes"
          className={modalStyles.field}
          value={notes}
          rows={2}
          onChange={e => setNotes(e.target.value)}
        />
      </div>
      <div className={modalStyles.footer}>
        <button type="button" className={modalStyles.cancelBtn} onClick={onCancel}>Annulla</button>
        {hasDate && (
          <button type="button" className={modalStyles.cancelBtn}
                  onClick={removeFromCalendar}
                  style={{ color: '#f87171' }}>
            Rimuovi
          </button>
        )}
        <button type="submit" className={modalStyles.primaryBtn}
                disabled={!calDate}>
          Salva
        </button>
      </div>
    </form>
  )
}

// --- Create task from Calendar pre-fill ----------------------------------

interface NewCalendarTaskDialogProps {
  day:                 DayKey
  initialCalendarDate: string
  onClose:             () => void
}

export function NewCalendarTaskDialog({
  day, initialCalendarDate, onClose,
}: NewCalendarTaskDialogProps) {
  const ref      = useModal(onClose)
  const announce = useAnnounce()
  const titleId  = useId()
  const close    = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal="true"
      className={`${modalStyles.dialog} ${modalStyles.medium}`}
      aria-labelledby={titleId}
      onClick={e => { if (e.target === e.currentTarget) close() }}
    >
      <div className={modalStyles.card} onClick={e => e.stopPropagation()}>
        <div className={modalStyles.header}>
          <div className={modalStyles.headerText}>
            <h2 id={titleId} className={modalStyles.title}>Nuova attività per il Calendario</h2>
            <p className={modalStyles.meta}>Sarà pianificata per {initialCalendarDate}</p>
          </div>
          <IconButton label="Chiudi" icon={<CloseIcon />} onClick={close} />
        </div>
        <TaskForm
          initial={{ ...EMPTY_DRAFT }}
          submitLabel="Aggiungi"
          onSubmit={draft => getDailyRepository().addTask(day, {
            ...draftToInput(draft),
            calendarDate: initialCalendarDate,
          })}
          onDone={task => {
            announce(`Aggiunta e pianificata nel Calendario: ${task.title}`)
            close()
          }}
          onCancel={close}
        />
      </div>
    </dialog>
  )
}
