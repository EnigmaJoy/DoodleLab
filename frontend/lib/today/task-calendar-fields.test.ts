import { describe, expect, it } from 'vitest'
import { InMemoryDailyRepository } from './daily-repository'

const DAY = '2026-12-10'

describe('Task calendar fields', () => {
  it('addTask stores calendarDate, startTime, endTime, allDay, calendarNotes', () => {
    const repo = new InMemoryDailyRepository()
    const result = repo.addTask(DAY, {
      title: 'Riunione',
      calendarDate:  '2026-12-15',
      startTime:     '09:00',
      endTime:       '10:00',
      allDay:        false,
      calendarNotes: 'Sala A',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.task.calendarDate).toBe('2026-12-15')
    expect(result.task.startTime).toBe('09:00')
    expect(result.task.endTime).toBe('10:00')
    expect(result.task.allDay).toBe(false)
    expect(result.task.calendarNotes).toBe('Sala A')
  })

  it('updateTask sets calendarDate and clears it', () => {
    const repo = new InMemoryDailyRepository()
    const { task } = repo.addTask(DAY, { title: 'X' }) as { ok: true; task: import('./types').Task }
    const updated = repo.updateTask(task.id, { calendarDate: '2026-12-20' })
    expect(updated.ok).toBe(true)
    if (!updated.ok) return
    expect(updated.task.calendarDate).toBe('2026-12-20')

    const cleared = repo.updateTask(task.id, { calendarDate: undefined })
    expect(cleared.ok).toBe(true)
    if (!cleared.ok) return
    expect(cleared.task.calendarDate).toBeUndefined()
  })

  it('updateTask rejects malformed startTime', () => {
    const repo = new InMemoryDailyRepository()
    const { task } = repo.addTask(DAY, { title: 'X' }) as { ok: true; task: import('./types').Task }
    const result = repo.updateTask(task.id, { startTime: '25:00' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    // malformed time is silently dropped
    expect(result.task.startTime).toBeUndefined()
  })

  it('updateTask rejects malformed calendarDate', () => {
    const repo = new InMemoryDailyRepository()
    const { task } = repo.addTask(DAY, { title: 'X' }) as { ok: true; task: import('./types').Task }
    const result = repo.updateTask(task.id, { calendarDate: 'not-a-date' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.task.calendarDate).toBeUndefined()
  })

  it('updateTask preserves existing calendar fields when not in patch', () => {
    const repo = new InMemoryDailyRepository()
    const { task } = repo.addTask(DAY, {
      title: 'X',
      calendarDate: '2026-12-15',
      startTime: '09:00',
    }) as { ok: true; task: import('./types').Task }
    const updated = repo.updateTask(task.id, { title: 'Y' })
    expect(updated.ok).toBe(true)
    if (!updated.ok) return
    expect(updated.task.calendarDate).toBe('2026-12-15')
    expect(updated.task.startTime).toBe('09:00')
  })

  it('task.day is never changed by calendar field updates', () => {
    const repo = new InMemoryDailyRepository()
    const { task } = repo.addTask(DAY, { title: 'X' }) as { ok: true; task: import('./types').Task }
    repo.updateTask(task.id, { calendarDate: '2099-01-01' })
    const fetched = repo.getTask(task.id)!
    expect(fetched.day).toBe(DAY)
  })
})
