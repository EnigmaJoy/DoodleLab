# Calendar Integration v1.0 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the Calendar from a read-only view into an interactive planning hub connected to Today (Tasks) and Board (Notes), without duplicating data.

**Architecture:** Approach A — Aggregator layer. Each section's repository remains the single source of truth. A new `calendar-aggregator.ts` module queries all three sources (CalendarRepository, DailyRepository, NoteContext) and produces a unified `DisplayCalendarItem[]` for rendering. New calendar fields are added to Task and Note; CalendarItem gains `endDate` for multi-day events.

**Tech stack:** Next.js 15 (App Router), React 19, TypeScript 5, Vitest 5, CSS Modules. All local dates use `DayKey = "YYYY-MM-DD"` derived from local time components, never `toISOString()`.

**Test command:** `cd frontend && npm test`
**Type check:** `cd frontend && npm run typecheck`

---

## File map

| File | Operation |
|---|---|
| `frontend/lib/today/types.ts` | Extend Task, NewTask, TaskPatch |
| `frontend/lib/today/daily-repository.ts` | Extend updateTask, addTask, add getAllTasks() |
| `frontend/lib/today/daily-repository.test.ts` | Extend with calendar field tests |
| `frontend/lib/today/task-calendar-fields.test.ts` | New — focused calendar field validation tests |
| `frontend/lib/note-types.ts` | Extend Note (startTime/endTime/allDay), allow id in ADD_NOTE |
| `frontend/lib/note-context.tsx` | Extend ADD_NOTE reducer to accept optional id |
| `frontend/__tests__/note-reducer.test.ts` | Extend with calendar field tests |
| `frontend/lib/calendar-repository.ts` | Add endDate to CalendarItem, getAllItems(), fix multi-day queries |
| `frontend/lib/calendar-repository.test.ts` | Extend with endDate + getAllItems tests |
| `frontend/lib/calendar-aggregator.ts` | New — getDisplayItemsForDate, getAllScheduledDates |
| `frontend/lib/calendar-aggregator.test.ts` | New |
| `frontend/lib/calendar-aggregator-dates.test.ts` | New |
| `frontend/lib/hooks/use-calendar-display-items.ts` | New — React hook wrapping the aggregator |
| `frontend/components/calendar/DayDetailPanel.tsx` | New — replaces TimelinePanel in CalendarView |
| `frontend/components/calendar/DayDetailPanel.module.css` | New |
| `frontend/components/calendar/CalendarItemModal.tsx` | New — inline edit/delete for all item sources |
| `frontend/components/calendar/CreateTypeModal.tsx` | New — choose item type when adding |
| `frontend/components/CalendarView.tsx` | Extend — use aggregator + new panels |
| `frontend/components/today/TaskDialogs.tsx` | Extend — add "Pianifica nel Calendario" view |
| `frontend/components/today/TodayView.tsx` | Extend — handle initialCalendarDate prop |
| `frontend/app/today/page.tsx` | Extend — pass searchParams to TodayView |
| `frontend/components/board/NoteDetail.tsx` | Extend — enable "Collega a un giorno" |
| `frontend/components/board/NoteBoard.tsx` | Extend — handle initialDueDate prop |
| `frontend/app/board/page.tsx` | Extend — pass searchParams to NoteBoard |

---

## Task 1: Extend Task type with calendar fields

**Files:**
- Modify: `frontend/lib/today/types.ts`
- Modify: `frontend/lib/today/daily-repository.ts` (lines 32, 110–118, 220–257)
- Create: `frontend/lib/today/task-calendar-fields.test.ts`
- Modify: `frontend/lib/today/daily-repository.test.ts`

- [ ] **Step 1: Write failing tests for new Task calendar fields**

Create `frontend/lib/today/task-calendar-fields.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

```
cd frontend && npm test -- task-calendar-fields
```
Expected: FAIL (calendarDate, startTime etc. are not in types yet)

- [ ] **Step 3: Extend Task, NewTask, TaskPatch in types.ts**

In `frontend/lib/today/types.ts`, replace the Task interface and related types:

```typescript
export interface Task {
  id:            string
  day:           DayKey
  title:         string
  status:        TaskStatus
  priority:      boolean
  deadline?:     string        // "HH:MM", local time on `day`
  isFocus:       boolean
  archived:      boolean
  createdAt:     number
  updatedAt:     number
  completedAt?:  number
  // Calendar scheduling fields (independent of `day`)
  calendarDate?:  DayKey    // date shown in Calendar; undefined = not in Calendar
  startTime?:     string    // "HH:MM"
  endTime?:       string    // "HH:MM"
  allDay?:        boolean
  calendarNotes?: string
}

export interface NewTask {
  title:         string
  priority?:     boolean
  /** "HH:MM" deadline ("entro le"); not a start time, never an appointment */
  deadline?:     string
  calendarDate?: DayKey
  startTime?:    string
  endTime?:      string
  allDay?:       boolean
  calendarNotes?: string
}

export type TaskPatch = Partial<Pick<Task,
  'title' | 'priority' | 'deadline' |
  'calendarDate' | 'startTime' | 'endTime' | 'allDay' | 'calendarNotes'
>>
```

- [ ] **Step 4: Add helper functions and extend updateTask/addTask in daily-repository.ts**

In `frontend/lib/today/daily-repository.ts`, add after the `cleanDeadline` function (around line 115):

```typescript
function cleanDayKey(value: string | undefined): string | undefined {
  if (!value) return undefined
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined
}

function cleanHHMM(value: string | undefined): string | undefined {
  if (!value) return undefined
  return parseTime(value) !== null ? value.trim() : undefined
}
```

Replace the `addTask` method body in `InMemoryDailyRepository` (around line 220–238):

```typescript
addTask(day: DayKey, input: NewTask): TaskResult {
  const title = cleanTitle(input.title)
  if (!title) return { ok: false, error: { type: 'empty-title' } }
  const refused = this.refused()
  if (refused) return refused
  const now = this.now()
  return this.store({
    id:           createId('task'),
    day,
    title,
    status:       'open',
    priority:     input.priority ?? false,
    deadline:     cleanDeadline(input.deadline),
    isFocus:      false,
    archived:     false,
    createdAt:    now,
    updatedAt:    now,
    calendarDate:  cleanDayKey(input.calendarDate),
    startTime:     cleanHHMM(input.startTime),
    endTime:       cleanHHMM(input.endTime),
    allDay:        input.allDay,
    calendarNotes: input.calendarNotes,
  })
}
```

Replace the `updateTask` method body (around line 240–257):

```typescript
updateTask(id: string, patch: TaskPatch): TaskResult {
  const task = this.tasks.get(id)
  if (!task) return { ok: false, error: { type: 'not-found' } }

  let title = task.title
  if (patch.title !== undefined) {
    const cleaned = cleanTitle(patch.title)
    if (!cleaned) return { ok: false, error: { type: 'empty-title' } }
    title = cleaned
  }

  const priority      = patch.priority ?? task.priority
  const deadline      = 'deadline'      in patch ? cleanDeadline(patch.deadline)       : task.deadline
  const calendarDate  = 'calendarDate'  in patch ? cleanDayKey(patch.calendarDate)     : task.calendarDate
  const startTime     = 'startTime'     in patch ? cleanHHMM(patch.startTime)          : task.startTime
  const endTime       = 'endTime'       in patch ? cleanHHMM(patch.endTime)            : task.endTime
  const allDay        = 'allDay'        in patch ? patch.allDay                        : task.allDay
  const calendarNotes = 'calendarNotes' in patch ? (patch.calendarNotes ?? undefined)  : task.calendarNotes

  if (
    title === task.title && priority === task.priority && deadline === task.deadline &&
    calendarDate === task.calendarDate && startTime === task.startTime &&
    endTime === task.endTime && allDay === task.allDay && calendarNotes === task.calendarNotes
  ) {
    return { ok: true, task }
  }

  const refused = this.refused()
  if (refused) return refused
  return this.store({
    ...task, title, priority, deadline,
    calendarDate, startTime, endTime, allDay, calendarNotes,
    updatedAt: this.now(),
  })
}
```

- [ ] **Step 5: Run tests to verify they pass**

```
cd frontend && npm test -- task-calendar-fields
```
Expected: PASS (5 tests)

- [ ] **Step 6: Run full test suite to check for regressions**

```
cd frontend && npm test
```
Expected: All existing tests still pass.

- [ ] **Step 7: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

---

## Task 2: Add `getAllTasks()` to DailyRepository

**Files:**
- Modify: `frontend/lib/today/daily-repository.ts`
- Modify: `frontend/lib/today/daily-repository.test.ts`

- [ ] **Step 1: Write failing test**

Add at the end of `frontend/lib/today/daily-repository.test.ts`:

```typescript
describe('getAllTasks', () => {
  it('returns all non-archived tasks across all days', () => {
    const repo = new InMemoryDailyRepository()
    repo.addTask('2026-12-01', { title: 'A' })
    repo.addTask('2026-12-02', { title: 'B' })
    repo.addTask('2026-12-03', { title: 'C', calendarDate: '2026-12-05' })

    const all = repo.getAllTasks()
    expect(all).toHaveLength(3)
    expect(all.map(t => t.title).sort()).toEqual(['A', 'B', 'C'])
  })

  it('excludes archived tasks', () => {
    const repo = new InMemoryDailyRepository()
    const r = repo.addTask('2026-12-01', { title: 'A' })
    if (!r.ok) throw new Error()
    repo.archiveTask(r.task.id)
    expect(repo.getAllTasks()).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```
cd frontend && npm test -- daily-repository.test
```
Expected: FAIL — `getAllTasks is not a function`

- [ ] **Step 3: Add getAllTasks to the DailyRepository interface and implementation**

In `frontend/lib/today/daily-repository.ts`, add to the `DailyRepository` interface (after `deleteTask`, around line 77):

```typescript
  /** All non-archived tasks regardless of day — used by calendar aggregator */
  getAllTasks(): Task[]
```

Add implementation to `InMemoryDailyRepository` (after `deleteTask` method):

```typescript
getAllTasks(): Task[] {
  return [...this.tasks.values()].filter(t => !t.archived)
}
```

- [ ] **Step 4: Run tests**

```
cd frontend && npm test -- daily-repository.test
```
Expected: PASS

---

## Task 3: Extend Note type with calendar fields + allow id in ADD_NOTE

**Files:**
- Modify: `frontend/lib/note-types.ts`
- Modify: `frontend/lib/note-context.tsx`
- Modify: `frontend/__tests__/note-reducer.test.ts`

- [ ] **Step 1: Write failing tests**

Add to `frontend/__tests__/note-reducer.test.ts`:

```typescript
import { noteReducer } from '@/lib/note-context'
import type { NoteState } from '@/lib/note-types'

// Add these test cases to the existing describe blocks, or add new ones:

describe('Note calendar fields', () => {
  const emptyState: NoteState = { notes: [], mode: 'free' }

  it('ADD_NOTE stores startTime, endTime, allDay on the note', () => {
    const state = noteReducer(emptyState, {
      type: 'ADD_NOTE',
      payload: { startTime: '10:00', endTime: '11:00', allDay: false },
    })
    expect(state.notes[0].startTime).toBe('10:00')
    expect(state.notes[0].endTime).toBe('11:00')
    expect(state.notes[0].allDay).toBe(false)
  })

  it('ADD_NOTE accepts an optional id in payload', () => {
    const state = noteReducer(emptyState, {
      type: 'ADD_NOTE',
      payload: { id: 'preset-id' },
    })
    expect(state.notes[0].id).toBe('preset-id')
  })

  it('UPDATE_NOTE sets and clears dueDate, startTime, endTime', () => {
    const state1 = noteReducer(emptyState, {
      type: 'ADD_NOTE',
      payload: { dueDate: '2026-12-15', startTime: '09:00' },
    })
    const noteId = state1.notes[0].id
    const state2 = noteReducer(state1, {
      type: 'UPDATE_NOTE',
      payload: { id: noteId, dueDate: undefined, startTime: undefined },
    })
    expect(state2.notes[0].dueDate).toBeUndefined()
    expect(state2.notes[0].startTime).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```
cd frontend && npm test -- note-reducer
```
Expected: FAIL

- [ ] **Step 3: Extend Note type in note-types.ts**

In `frontend/lib/note-types.ts`, extend the `Note` interface:

```typescript
export interface Note {
  id:        string
  content:   string
  color:     NoteColor
  rotation:  number          // degrees, range −3…+3, fixed at creation
  position:  NotePosition
  stickers:  StickerKey[]
  pinned:    boolean
  createdAt: string          // ISO-8601
  updatedAt: string          // ISO-8601
  dueDate?:  string          // ISO-8601 date, optional — calendar date
  startTime?: string         // "HH:MM", optional
  endTime?:   string         // "HH:MM", optional
  allDay?:    boolean
}
```

Change the `NoteAction` for `ADD_NOTE` to allow an optional `id` in the payload:

```typescript
export type NoteAction =
  | { type: 'ADD_NOTE';    payload: Partial<Omit<Note, 'id'>> & { id?: string } }
  | { type: 'UPDATE_NOTE'; payload: { id: string } & Partial<Omit<Note, 'id' | 'position'>> }
  | { type: 'MOVE_NOTE';   payload: { id: string; xPct: number; yPct: number } }
  | { type: 'DELETE_NOTE'; payload: { id: string } }
  | { type: 'TOGGLE_PIN';  payload: { id: string } }
  | { type: 'SET_VIEW';    payload: { mode: ViewMode } }
```

- [ ] **Step 4: Update the ADD_NOTE case in note-context.tsx reducer**

In `frontend/lib/note-context.tsx`, replace the `ADD_NOTE` case:

```typescript
case 'ADD_NOTE': {
  const now: string = new Date().toISOString()
  const { id: providedId, ...rest } = action.payload
  const note: Note = {
    id:        providedId ?? crypto.randomUUID(),
    content:   '',
    color:     'yellow',
    rotation:  generateRotation(),
    position:  { xPct: 0.35, yPct: 0.35 },
    stickers:  [],
    pinned:    false,
    createdAt: now,
    updatedAt: now,
    ...rest,
  }
  return { ...state, notes: [...state.notes, note] }
}
```

- [ ] **Step 5: Run tests**

```
cd frontend && npm test -- note-reducer
```
Expected: PASS

- [ ] **Step 6: Run full suite**

```
cd frontend && npm test
```
Expected: All pass.

---

## Task 4: Extend CalendarItem with `endDate` + `getAllItems()` + multi-day queries

**Files:**
- Modify: `frontend/lib/calendar-repository.ts`
- Modify: `frontend/lib/calendar-repository.test.ts`

- [ ] **Step 1: Write failing tests**

Add to `frontend/lib/calendar-repository.test.ts`:

```typescript
describe('getAllItems', () => {
  it('returns all stored items', () => {
    const repo = new LocalCalendarRepository(new LocalStorageAdapter())
    const count = repo.getAllItems().length
    expect(count).toBeGreaterThan(0)
    // Should equal total items count
    expect(repo.getAllItems()).toHaveLength(count)
  })
})

describe('multi-day events (endDate)', () => {
  it('getItemsForDate includes multi-day events on each day of the range', () => {
    localStorage.clear()
    const repo = new LocalCalendarRepository(new LocalStorageAdapter())
    // Clear mock items for a clean test
    for (const item of repo.getAllItems()) repo.deleteItem(item.id)

    repo.addItem({
      date: '2026-12-10',
      endDate: '2026-12-12',
      kind: 'event',
      title: 'Conferenza',
    })

    expect(repo.getItemsForDate('2026-12-10')).toHaveLength(1)
    expect(repo.getItemsForDate('2026-12-11')).toHaveLength(1)
    expect(repo.getItemsForDate('2026-12-12')).toHaveLength(1)
    expect(repo.getItemsForDate('2026-12-13')).toHaveLength(0)
  })

  it('getDatesWithItems includes all days of a multi-day event', () => {
    localStorage.clear()
    const repo = new LocalCalendarRepository(new LocalStorageAdapter())
    for (const item of repo.getAllItems()) repo.deleteItem(item.id)

    repo.addItem({
      date: '2026-12-10',
      endDate: '2026-12-12',
      kind: 'event',
      title: 'Multi',
    })

    const dates = repo.getDatesWithItems()
    expect(dates.has('2026-12-10')).toBe(true)
    expect(dates.has('2026-12-11')).toBe(true)
    expect(dates.has('2026-12-12')).toBe(true)
    expect(dates.has('2026-12-13')).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```
cd frontend && npm test -- calendar-repository
```
Expected: FAIL — `getAllItems is not a function`, multi-day tests fail

- [ ] **Step 3: Extend CalendarItem interface and repository**

In `frontend/lib/calendar-repository.ts`:

1. Add `endDate` to `CalendarItem`:

```typescript
export interface CalendarItem {
  id:       string
  date:     string        // YYYY-MM-DD
  endDate?: string        // YYYY-MM-DD, for multi-day events
  kind:     EventKind
  title:    string
  time?:    string        // HH:MM
  color?:   'blue' | 'green' | 'orange' | 'purple'
  note?:    string
  groupId?: string
  detail?: {
    location?: string
    calendar?: string
    note?:     string
    alert?:    string
    origin?:   string
    alsoOn?:   string
    repeats?:  string
    timeEnd?:  string
  }
  createdAt: string       // ISO-8601
}
```

2. Add `getAllItems()` to the `CalendarRepository` interface:

```typescript
export interface CalendarRepository {
  subscribe(listener: () => void): () => void
  getVersion(): number

  // Read
  getItem(id: string): CalendarItem | undefined
  getItemsForDate(date: string): CalendarItem[]
  getAllItems(): CalendarItem[]
  getDatesWithItems(): Set<string>
  getGroupsForDate(date: string): Map<string, CalendarItem[]>

  // Write
  addItem(input: NewCalendarItem): CalendarItem
  updateItem(id: string, patch: CalendarItemPatch): CalendarItem | null
  deleteItem(id: string): boolean
}
```

3. Replace `getItemsForDate` and `getDatesWithItems` in `LocalCalendarRepository`, and add `getAllItems()`:

```typescript
getAllItems(): CalendarItem[] {
  return [...this.items.values()]
}

getItemsForDate(date: string): CalendarItem[] {
  return [...this.items.values()].filter(item => {
    const start = item.date
    const end   = item.endDate ?? item.date
    return start <= date && date <= end
  })
}

getDatesWithItems(): Set<string> {
  const dates = new Set<string>()
  for (const item of this.items.values()) {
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
  return dates
}
```

- [ ] **Step 4: Run tests**

```
cd frontend && npm test -- calendar-repository
```
Expected: PASS

- [ ] **Step 5: Run full suite**

```
cd frontend && npm test
```
Expected: All pass.

---

## Task 5: Create `calendar-aggregator.ts` with `getDisplayItemsForDate`

**Files:**
- Create: `frontend/lib/calendar-aggregator.ts`
- Create: `frontend/lib/calendar-aggregator.test.ts`

- [ ] **Step 1: Write failing tests**

Create `frontend/lib/calendar-aggregator.test.ts`:

```typescript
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
      [makeTask()],  // no calendarDate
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
```

- [ ] **Step 2: Run test to verify it fails**

```
cd frontend && npm test -- calendar-aggregator.test
```
Expected: FAIL — module not found

- [ ] **Step 3: Create calendar-aggregator.ts**

Create `frontend/lib/calendar-aggregator.ts`:

```typescript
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
```

- [ ] **Step 4: Run tests**

```
cd frontend && npm test -- calendar-aggregator.test
```
Expected: PASS (all 11 tests)

---

## Task 6: Add `getAllScheduledDates` to aggregator

**Files:**
- Modify: `frontend/lib/calendar-aggregator.ts`
- Create: `frontend/lib/calendar-aggregator-dates.test.ts`

- [ ] **Step 1: Write failing tests**

Create `frontend/lib/calendar-aggregator-dates.test.ts`:

```typescript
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
      [task('2026-12-10')],  // same date — should not create duplicates
      [note('2026-12-20')],
    )
    expect(dates.size).toBe(2)
    expect(dates.has('2026-12-10')).toBe(true)
    expect(dates.has('2026-12-20')).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```
cd frontend && npm test -- calendar-aggregator-dates
```
Expected: FAIL — `getAllScheduledDates is not exported`

- [ ] **Step 3: Add getAllScheduledDates to calendar-aggregator.ts**

Append to `frontend/lib/calendar-aggregator.ts`:

```typescript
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
    if (note.dueDate) dates.add(note.dueDate)
  }

  return dates
}
```

- [ ] **Step 4: Run tests**

```
cd frontend && npm test -- calendar-aggregator-dates
```
Expected: PASS (8 tests)

- [ ] **Step 5: Run full suite**

```
cd frontend && npm test
```
Expected: All pass.

---

## Task 7: Create `useCalendarDisplayItems` hook

**Files:**
- Create: `frontend/lib/hooks/use-calendar-display-items.ts`

This hook subscribes to all three data sources and returns `DisplayCalendarItem[]` for a given date, plus the full set of scheduled dates for the cell indicators.

- [ ] **Step 1: Create the hook**

Create `frontend/lib/hooks/use-calendar-display-items.ts`:

```typescript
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
```

No test file for this hook — it's a thin wiring layer over already-tested pure functions and the existing subscription pattern. The integration is verified in Task 11.

- [ ] **Step 2: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

---

## Task 8: Create `DayDetailPanel` component

**Files:**
- Create: `frontend/components/calendar/DayDetailPanel.tsx`
- Create: `frontend/components/calendar/DayDetailPanel.module.css`

The panel shows the unified item list for a selected day: items with time ordered ascending, then a "Senza orario" group. An "Aggiungi" button opens the creation flow. Clicking an item calls `onItemClick`.

- [ ] **Step 1: Create DayDetailPanel.module.css**

Create `frontend/components/calendar/DayDetailPanel.module.css`:

```css
.panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  gap: 12px;
}

.headerLeft {
  flex: 1;
  min-width: 0;
}

.dayName {
  font-size: 0.875rem;
  font-weight: 600;
  opacity: 0.65;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.dayDate {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
}

.headerActions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.addBtn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 24px;
  border: none;
  background: var(--btn-surface, rgba(255,255,255,0.90));
  color: var(--btn-label, #1a1a1a);
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.addBtn:focus-visible {
  outline: 2px solid var(--focus-ring, #fff);
  outline-offset: 2px;
}

.closeBtn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255,255,255,0.12);
  color: inherit;
  cursor: pointer;
  font-size: 1.1rem;
}

.closeBtn:focus-visible {
  outline: 2px solid var(--focus-ring, #fff);
  outline-offset: 2px;
}

.body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0 20px;
}

.empty {
  padding: 32px 20px;
  text-align: center;
  opacity: 0.55;
  font-size: 0.875rem;
  line-height: 1.5;
}

.sectionLabel {
  padding: 12px 20px 4px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.5;
}

.divider {
  margin: 8px 20px;
  border: none;
  border-top: 1px solid rgba(255,255,255,0.12);
}

.item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 20px;
  border: none;
  background: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: 0;
  transition: background 150ms;
}

.item:hover,
.item:focus-visible {
  background: rgba(255,255,255,0.08);
  outline: none;
}

.item:focus-visible {
  box-shadow: inset 0 0 0 2px var(--focus-ring, #fff);
}

.itemDot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: rgba(255,255,255,0.5);
}

.itemDotToday  { background: #60a5fa; }
.itemDotBoard  { background: #fbbf24; }

.itemBody {
  flex: 1;
  min-width: 0;
}

.itemTitle {
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.itemTitle--done {
  opacity: 0.45;
  text-decoration: line-through;
}

.itemMeta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  opacity: 0.6;
  margin-top: 2px;
}

.badge {
  font-size: 0.6875rem;
  padding: 1px 6px;
  border-radius: 10px;
  background: rgba(255,255,255,0.15);
  font-weight: 500;
}
```

- [ ] **Step 2: Create DayDetailPanel.tsx**

Create `frontend/components/calendar/DayDetailPanel.tsx`:

```typescript
// components/calendar/DayDetailPanel.tsx
'use client'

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

  const timed    = items.filter(i => i.startTime)
  const allDay   = items.filter(i => !i.startTime)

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
    item.source === 'today' && styles.itemDotToday,
    item.source === 'board' && styles.itemDotBoard,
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
        <span className={`${styles.itemTitle} ${item.done ? styles['itemTitle--done'] : ''}`}>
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
```

- [ ] **Step 3: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

---

## Task 9: Create `CalendarItemModal` for editing items inline

**Files:**
- Create: `frontend/components/calendar/CalendarItemModal.tsx`

This modal handles all three `source` types. For `'today'` and `'board'` sources it shows only the calendar-relevant fields. All sources have "Rimuovi dal Calendario" and "Elimina" actions.

- [ ] **Step 1: Create CalendarItemModal.tsx**

Create `frontend/components/calendar/CalendarItemModal.tsx`:

```typescript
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
        date:  calDate!,
        time:  start,
        detail: end ? { timeEnd: end } : undefined,
        note:  noteText,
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
      // Removing a native calendar item from calendar = deleting it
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
    item.source === 'today'    ? 'Task nel Calendario' :
    item.source === 'board'    ? 'Nota nel Calendario' :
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
        {/* Title — read-only for cross-section items */}
        <div>
          <div className={modalStyles.fieldLabel}>Titolo</div>
          <div style={{ padding: '8px 0', fontWeight: 500, opacity: item.source !== 'calendar' ? 0.7 : 1 }}>
            {item.title}
          </div>
        </div>

        {/* Date */}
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

        {/* Times */}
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

        {/* Notes */}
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

        {/* Cross-section links */}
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

        {/* Destructive actions */}
        <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '12px' }}>
          {item.source !== 'calendar' && (
            <button type="button" className={modalStyles.cancelBtn}
                    onClick={handleRemoveFromCalendar}
                    style={{ flex: 1 }}>
              Rimuovi dal Calendario
            </button>
          )}
          <button type="button"
                  className={`${modalStyles.cancelBtn}`}
                  style={{ color: '#f87171', flex: 1 }}
                  onClick={() => setConfirmDel(true)}>
            Elimina
          </button>
        </div>
      </div>
    </FormModal>
  )
}
```

- [ ] **Step 2: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

---

## Task 10: Create `CreateTypeModal`

**Files:**
- Create: `frontend/components/calendar/CreateTypeModal.tsx`

The modal lets the user choose between creating a native CalendarItem (inline), a Task (navigates to Today), or a Note (navigates to Board). For the native CalendarItem path, it shows an inline creation form.

- [ ] **Step 1: Create CreateTypeModal.tsx**

Create `frontend/components/calendar/CreateTypeModal.tsx`:

```typescript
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
      kind:  'event',
      title: trimmed,
      time:  startTime || undefined,
      note:  noteText  || undefined,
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

  // step === 'create-event'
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
```

- [ ] **Step 2: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

---

## Task 11: Wire new components into CalendarView

**Files:**
- Modify: `frontend/components/CalendarView.tsx`

Replace the `TimelinePanel` + `GroupDetailPanel` overlay with the new `DayDetailPanel` + `CalendarItemModal` + `CreateTypeModal`. Extend day cell indicator to use `useAllScheduledDates`.

- [ ] **Step 1: Rewrite CalendarView.tsx**

Replace the full content of `frontend/components/CalendarView.tsx`:

```typescript
// components/CalendarView.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AppHeader } from '@/design-system/AppHeader'
import { formatMonthYear, dateString } from '@/lib/calendar-utils'
import { useFocusReturn } from '@/lib/hooks/use-focus-return'
import { useCalendarNavigation } from '@/lib/hooks/use-calendar-navigation'
import { useCalendarOverlay } from '@/lib/hooks/use-calendar-overlay'
import { useCalendarDisplayItems, useAllScheduledDates } from '@/lib/hooks/use-calendar-display-items'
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

  const displayItems    = useCalendarDisplayItems(overlay.selectedDate)
  const scheduledDates  = useAllScheduledDates()

  const [editItem,     setEditItem]     = useState<DisplayCalendarItem | null>(null)
  const [showCreate,   setShowCreate]   = useState(false)

  // Focus the grid cell when focusedDate changes (only while overlay is closed)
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
              const hasItems   = scheduledDates.has(ds)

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
                      isToday    ? 'oggi'      : null,
                      hasItems   ? 'ha eventi' : null,
                    ].filter(Boolean).join(', ')}
                    aria-current={isToday    ? 'date'  : undefined}
                    aria-pressed={isSelected ? true    : undefined}
                  >
                    <span className="cal-day-number">{day}</span>
                    {hasItems && (
                      <span className="cal-item-dot" aria-hidden="true" />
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
```

Note: The `cal-item-dot` class needs to be added to the calendar's global CSS. Add this to the app's global stylesheet:

```css
/* In the calendar section of globals.css — add alongside existing cal-* rules */
.cal-item-dot {
  display: block;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.65);
  margin: 2px auto 0;
}
```

- [ ] **Step 2: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

- [ ] **Step 3: Run full test suite**

```
cd frontend && npm test
```
Expected: All pass. (TimelinePanel tests are unaffected as that component isn't deleted.)

---

## Task 12: Add "Pianifica nel Calendario" to TaskActionsDialog + pre-fill in Today

**Files:**
- Modify: `frontend/components/today/TaskDialogs.tsx`
- Modify: `frontend/components/today/TodayView.tsx`
- Modify: `frontend/app/today/page.tsx`

This adds a new `'schedule-calendar'` view to the existing `TaskActionsDialog` multi-view pattern, and makes `TodayPage` pass `searchParams.calendarDate` down to `TodayView`, which then auto-opens a creation dialog.

- [ ] **Step 1: Extend TaskDialogs.tsx — add schedule-calendar view**

In `frontend/components/today/TaskDialogs.tsx`:

1. Change the `View` type (around line 144):

```typescript
type View = 'menu' | 'edit' | 'confirm-delete' | 'schedule-calendar'
```

2. In `TaskActionsDialog`, add `CalendarIcon` to imports from `'./icons'`. (Check the icons file — if `CalendarIcon` exists use it, otherwise use a placeholder SVG inline.)

3. Inside the `view === 'menu'` action list (after the "Pianifica un blocco" button, around line 274), add:

```typescript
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
```

4. Add the `schedule-calendar` view rendering inside the `TaskActionsDialog` body (after the `view === 'edit'` block):

```typescript
{view === 'schedule-calendar' && (
  <ScheduleCalendarForm
    task={task}
    onDone={() => { announce(`Pianificata nel Calendario: ${task.title}`); go('menu', 'schedule-cal') }}
    onCancel={() => go('menu', 'schedule-cal')}
  />
)}
```

5. Add the `ScheduleCalendarForm` component inside `TaskDialogs.tsx` (after `TaskForm`):

```typescript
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
```

Add `parseTime` to the imports at the top of the file (it's already in `@/lib/day`):
```typescript
import { parseTime, type DayKey } from '@/lib/day'
```

- [ ] **Step 2: Modify TodayPage to pass calendarDate**

Replace `frontend/app/today/page.tsx`:

```typescript
// app/today/page.tsx
import type { Metadata } from 'next'
import { SECTIONS } from '@/lib/sections'
import { TodayView } from '@/components/today/TodayView'

const section = SECTIONS.find(s => s.id === 'today')!
export const metadata: Metadata = { title: section.title }

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ calendarDate?: string }>
}) {
  const params = await searchParams
  return <TodayView initialCalendarDate={params.calendarDate} />
}
```

- [ ] **Step 3: Modify TodayView to accept and handle initialCalendarDate**

In `frontend/components/today/TodayView.tsx`, change the function signature and add the creation dialog:

1. Change function signature:
```typescript
export function TodayView({ initialCalendarDate }: { initialCalendarDate?: string } = {}) {
```

2. Add state inside the function (after the existing `useState` calls):
```typescript
const [calendarCreateOpen, setCalendarCreateOpen] = useState(!!initialCalendarDate)
```

3. Add the new task dialog at the end of the returned JSX (before the closing root div):
```typescript
{calendarCreateOpen && initialCalendarDate && (
  <NewCalendarTaskDialog
    day={toDayKey(new Date())}
    initialCalendarDate={initialCalendarDate}
    onClose={() => setCalendarCreateOpen(false)}
  />
)}
```

4. Add `NewCalendarTaskDialog` component to `TaskDialogs.tsx` (or define inline in TodayView). To keep it simple, add to `TaskDialogs.tsx`:

```typescript
// --- Create task from Calendar pre-fill ----------------------------------

interface NewCalendarTaskDialogProps {
  day:                DayKey
  initialCalendarDate: string
  onClose:            () => void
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
```

Add the import of `NewCalendarTaskDialog` in `TodayView.tsx`.

- [ ] **Step 4: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

- [ ] **Step 5: Run full test suite**

```
cd frontend && npm test
```
Expected: All pass.

---

## Task 13: Enable "Collega a un giorno" in NoteDetail

**Files:**
- Modify: `frontend/components/board/NoteDetail.tsx`

The existing "Collega a un giorno" button is disabled. Enable it to open a scheduling modal using `FormModal`.

- [ ] **Step 1: Modify NoteDetail.tsx**

In `frontend/components/board/NoteDetail.tsx`:

1. Add imports at the top:
```typescript
import { useState } from 'react' // already present — no change needed
import { FormModal } from '@/design-system/FormModal'
import { parseTime } from '@/lib/day'
import modalStyles from '@/design-system/Modal.module.css'
```

2. Add state inside `NoteDetail`:
```typescript
const [scheduleOpen, setScheduleOpen] = useState(false)
const [schedDate,    setSchedDate]    = useState(note.dueDate ?? '')
const [schedStart,   setSchedStart]   = useState(note.startTime ?? '')
const [schedEnd,     setSchedEnd]     = useState(note.endTime   ?? '')
const [schedTimeErr, setSchedTimeErr] = useState<string | null>(null)
```

3. Add handler:
```typescript
function handleScheduleSave() {
  if (schedStart && schedEnd) {
    const s = parseTime(schedStart)
    const e = parseTime(schedEnd)
    if (s !== null && e !== null && e < s) {
      setSchedTimeErr("L'orario di fine non può precedere quello di inizio.")
      return
    }
  }
  dispatch({ type: 'UPDATE_NOTE', payload: {
    id,
    dueDate:   schedDate   || undefined,
    startTime: schedStart  || undefined,
    endTime:   schedEnd    || undefined,
  }})
  setScheduleOpen(false)
}

function handleRemoveFromCalendar() {
  dispatch({ type: 'UPDATE_NOTE', payload: {
    id,
    dueDate:   undefined,
    startTime: undefined,
    endTime:   undefined,
    allDay:    undefined,
  }})
  setScheduleOpen(false)
}
```

4. Replace the disabled "Collega a un giorno" button with an enabled one:
```typescript
{/* Replace the disabled Collega a un giorno entry in the tool grid */}
<button
  key="collega"
  className="note-tool-btn"
  onClick={() => setScheduleOpen(true)}
  aria-label="Collega a un giorno nel Calendario"
>
  <span className="note-tool-icon" aria-hidden="true">📅</span>
  <span>
    {note.dueDate
      ? `Calendario: ${note.dueDate}`
      : 'Collega a un giorno'}
  </span>
</button>
```

5. Add the modal at the end of the component (before the closing `</main>`):
```typescript
{scheduleOpen && (
  <FormModal
    title="Pianifica nel Calendario"
    confirmLabel="Salva"
    onConfirm={handleScheduleSave}
    onClose={() => setScheduleOpen(false)}
  >
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div className={modalStyles.formRow}>
        <label htmlFor="note-sched-date" className={modalStyles.fieldLabel}>Data</label>
        <input
          id="note-sched-date"
          type="date"
          className={modalStyles.field}
          value={schedDate}
          onChange={e => setSchedDate(e.target.value)}
          data-autofocus
        />
      </div>
      <div className={modalStyles.formRow}>
        <label htmlFor="note-sched-start" className={modalStyles.fieldLabel}>Inizio</label>
        <input
          id="note-sched-start"
          type="time"
          className={modalStyles.field}
          value={schedStart}
          onChange={e => { setSchedStart(e.target.value); setSchedTimeErr(null) }}
        />
      </div>
      <div className={modalStyles.formRow}>
        <label htmlFor="note-sched-end" className={modalStyles.fieldLabel}>Fine</label>
        <input
          id="note-sched-end"
          type="time"
          className={modalStyles.field}
          value={schedEnd}
          onChange={e => { setSchedEnd(e.target.value); setSchedTimeErr(null) }}
        />
      </div>
      {schedTimeErr && <p className={modalStyles.error} role="alert">{schedTimeErr}</p>}
      {note.dueDate && (
        <button type="button" className={modalStyles.cancelBtn}
                style={{ color: '#f87171' }}
                onClick={handleRemoveFromCalendar}>
          Rimuovi dal Calendario
        </button>
      )}
    </div>
  </FormModal>
)}
```

- [ ] **Step 2: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

- [ ] **Step 3: Run full test suite**

```
cd frontend && npm test
```
Expected: All pass.

---

## Task 14: Board pre-fill from Calendar navigation

**Files:**
- Modify: `frontend/components/board/NoteBoard.tsx`
- Modify: `frontend/app/board/page.tsx`

When `/board?dueDate=YYYY-MM-DD` is loaded, NoteBoard auto-creates a note with the given `dueDate` and navigates to its detail page.

- [ ] **Step 1: Modify BoardPage to pass dueDate**

Replace `frontend/app/board/page.tsx`:

```typescript
// app/board/page.tsx
import type { Metadata } from 'next'
import { NoteBoard } from '@/components/board/NoteBoard'

export const metadata: Metadata = { title: 'Lavagna' }

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ dueDate?: string }>
}) {
  const params = await searchParams
  return <NoteBoard initialDueDate={params.dueDate} />
}
```

- [ ] **Step 2: Modify NoteBoard to accept and handle initialDueDate**

In `frontend/components/board/NoteBoard.tsx`:

1. Change function signature:
```typescript
export function NoteBoard({ initialDueDate }: { initialDueDate?: string } = {}) {
```

2. Add `useEffect` to auto-create a note when `initialDueDate` is set. Add near the top of the function body, after the `useRouter` and `useNoteContext` hooks:

```typescript
const hasCreated = useRef(false)

useEffect(() => {
  if (!initialDueDate || hasCreated.current) return
  hasCreated.current = true
  const newId = crypto.randomUUID()
  dispatch({
    type: 'ADD_NOTE',
    payload: {
      id:      newId,
      dueDate: initialDueDate,
      color:   COLORS[Math.floor(Math.random() * COLORS.length)],
      position: { xPct: 0.35 + (Math.random() * 0.1), yPct: 0.35 + (Math.random() * 0.1) },
    },
  })
  router.replace(`/board/${newId}`)
}, []) // eslint-disable-line react-hooks/exhaustive-deps
```

Note: The `useRef` import must be added if not already present. Check imports — `useRef` is already imported from the existing `useRef` usages in `NoteBoard`.

- [ ] **Step 3: Run typecheck**

```
cd frontend && npm run typecheck
```
Expected: No errors.

- [ ] **Step 4: Run full test suite**

```
cd frontend && npm test
```
Expected: All pass.

---

## Self-review checklist

After implementing all tasks, verify these spec requirements are covered:

| Requirement | Task |
|---|---|
| Creazione elemento con data e orario dal Calendario | T10, T11 |
| Creazione con data ma senza orario (gruppo Senza orario) | T8, T10 |
| Inserimento e modifica delle note | T9 |
| Visualizzazione task datata da Oggi | T5, T7, T11 |
| Visualizzazione nota datata da Lavagna | T5, T7, T11 |
| Assenza dal Calendario di elementi senza data | T5 (filter logic) |
| Modifica data con aggiornamento posizione | T9 |
| Rimozione data senza perdita elemento | T9, T12, T13 |
| Eliminazione elemento senza riferimenti residui | T9 |
| Nessuna duplicazione | T5 (merge logic, no copy) |
| Coerenza stato completamento | T5 (done field) |
| Persistenza dopo ricarica | T1 (storage unchanged), T3 |
| Funzionamento offline | Unchanged (vault untouched) |
| Conservazione dati precedenti | T1–T4 (all new fields optional) |
| Gestione cambi di mese e anno | T11 (nav unchanged) |
| Nessuno slittamento di data per fuso orario | T1 (DayKey local), T5 |
| Compatibilità otto palette | Unchanged |
| Nessuna regressione nelle tre sezioni | npm test after each task |
| "Pianifica nel Calendario" per task esistente | T12 |
| "Collega a un giorno" per note esistenti | T13 |
| Pre-fill da Calendario → Oggi | T12 |
| Pre-fill da Calendario → Lavagna | T14 |
| Multi-day CalendarItem in ogni giorno dell'intervallo | T4, T5, T6 |
