# Oggi Layout Final Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **No git commits** without explicit approval from Grace.

**Goal:** Implement the final Oggi layout: full-width quick-action row, dynamically bounded "Prossime cose" height tied to "La giornata", internal task-list scrolling, unfinished-first task ordering, and improved panel contrast.

**Architecture:** Pure CSS + minimal React changes. The max-height constraint uses a `ResizeObserver` in `TodayView` that sets a `--prossime-max-h` CSS custom property on the tasks card element; CSS applies `max-height: var(--prossime-max-h, none)` and overrides to `none` on mobile. The quick-action row already sits as a third grid child in `.todayb-layout`; adding `grid-column: 1 / -1` makes it span both columns. Task ordering is a derived display array — no stored data changes. Panel contrast is fixed with scoped CSS overrides inside `.todayb-tools-tray-inner`.

**Tech Stack:** Next.js 15, React 19, TypeScript, Vitest + React Testing Library, plain CSS (globals.css)

---

## File Map

| File | Change |
|---|---|
| `frontend/app/globals.css` | 5 targeted edits (tools section, layout, tasks card, task list, panel overrides) |
| `frontend/components/today/TodayToolsRow.tsx` | 1 label change |
| `frontend/components/today/TodayView.tsx` | Add `data-today` attr on left column; add ResizeObserver `useEffect` |
| `frontend/components/today/TodayDayTimeline.tsx` | Add `data-today="day-card"` to outer `<section>` |
| `frontend/components/today/TodayNextTasksCard.tsx` | Add `data-today` attr; restructure task rendering (remove slices, add display order) |

No new files. No changes to: repository, types, timeline logic, timer, auth, Calendar, Lavagna.

---

## Task 1 — Rename Timer chip; full-width quick-action row

**Files:**
- Modify: `frontend/components/today/TodayToolsRow.tsx:13-18`
- Modify: `frontend/app/globals.css:3630-3634`

- [ ] **Step 1.1: Rename the chip label**

In `TodayToolsRow.tsx`, change line 17:

```ts
// Before
{ id: 'timer',   label: 'Timer visivo', Icon: HourglassIcon },

// After
{ id: 'timer',   label: 'Timer',        Icon: HourglassIcon },
```

- [ ] **Step 1.2: Make the tools section span both grid columns**

In `globals.css`, find `.todayb-tools-section` (line ~3630) and add `grid-column: 1 / -1`:

```css
/* Before */
.todayb-tools-section {
  display:        flex;
  flex-direction: column;
  gap:            12px;
}

/* After */
.todayb-tools-section {
  grid-column:    1 / -1;
  display:        flex;
  flex-direction: column;
  gap:            12px;
}
```

This makes `TodayToolsRow` span both grid columns on desktop. On mobile (`max-width: 860px`) the grid collapses to 1 column, so `grid-column: 1 / -1` is a no-op — no breakpoint override needed.

- [ ] **Step 1.3: Verify in the browser**

Run `cd frontend && npm run dev`, open Oggi. Confirm:
- Four chips appear in a single full-width row below the two-column layout.
- The chip previously labeled "Timer visivo" now reads "Timer".
- Icon and click behaviour are unchanged.

---

## Task 2 — Add data attributes for ResizeObserver

**Files:**
- Modify: `frontend/components/today/TodayView.tsx:163-174`
- Modify: `frontend/components/today/TodayDayTimeline.tsx:117-118`
- Modify: `frontend/components/today/TodayNextTasksCard.tsx:62`

- [ ] **Step 2.1: Mark the left column in TodayView**

In `TodayView.tsx`, find the left column div (line ~164) and add the data attribute:

```tsx
// Before
<div className="todayb-col-left">

// After
<div className="todayb-col-left" data-today="col-left">
```

- [ ] **Step 2.2: Mark the day card in TodayDayTimeline**

In `TodayDayTimeline.tsx`, find the outer `<section>` (line ~118) and add the data attribute:

```tsx
// Before
<section className="todayb-card todayb-day-card" aria-labelledby="todayb-day-title">

// After
<section className="todayb-card todayb-day-card" aria-labelledby="todayb-day-title" data-today="day-card">
```

- [ ] **Step 2.3: Mark the tasks card in TodayNextTasksCard**

In `TodayNextTasksCard.tsx`, find the outer `<section>` (line ~62) and add the data attribute:

```tsx
// Before
<section className="todayb-card todayb-tasks-card" aria-labelledby="todayb-tasks-title">

// After
<section className="todayb-card todayb-tasks-card" aria-labelledby="todayb-tasks-title" data-today="tasks-card">
```

- [ ] **Step 2.4: Verify attributes are present**

Run `cd frontend && npx tsc --noEmit`. Expect: no errors.

---

## Task 3 — ResizeObserver max-height hook in TodayView

**Files:**
- Modify: `frontend/components/today/TodayView.tsx`

- [ ] **Step 3.1: Add the ResizeObserver useEffect**

In `TodayView.tsx`, add a new `useEffect` after the existing day-change `useEffect` (after line ~102). The effect runs whenever `displayedDay` changes (new day key means new mounted components).

```tsx
// Add at top of file imports — no new imports needed; ResizeObserver is a browser global.

// Add this useEffect inside TodayView(), after the existing useEffect:
useEffect(() => {
  if (displayedDay === null || !rootRef.current) return
  const root = rootRef.current

  const update = () => {
    const tasksCard = root.querySelector<HTMLElement>('[data-today="tasks-card"]')
    if (!tasksCard) return

    // On mobile (single-column), remove the constraint and bail
    if (window.innerWidth <= 860) {
      tasksCard.style.removeProperty('--prossime-max-h')
      return
    }

    const dayCard = root.querySelector<HTMLElement>('[data-today="day-card"]')
    if (!dayCard) return

    const dayBottom  = dayCard.getBoundingClientRect().bottom
    const tasksTop   = tasksCard.getBoundingClientRect().top
    const max        = Math.floor(dayBottom - tasksTop)

    // Only apply when there's meaningful space (avoid a near-zero max-height on first paint)
    if (max > 50) {
      tasksCard.style.setProperty('--prossime-max-h', `${max}px`)
    }
  }

  const colLeft = root.querySelector('[data-today="col-left"]')
  const dayCard = root.querySelector('[data-today="day-card"]')
  if (!colLeft || !dayCard) return

  // Watch the left column (FocusCard / NowCard height changes move tasks card top)
  // Watch the day card (timeline height changes move the allowed bottom boundary)
  // Do NOT watch the tasks card itself — that would create a feedback loop
  const ro = new ResizeObserver(update)
  ro.observe(colLeft)
  ro.observe(dayCard)

  window.addEventListener('resize', update)

  // Schedule after first paint so getBoundingClientRect() returns stable values
  const raf = requestAnimationFrame(update)

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    window.removeEventListener('resize', update)
  }
}, [displayedDay])
```

Place this new `useEffect` directly after the existing `useEffect` that sets up the day-change interval (the one ending at line ~102).

- [ ] **Step 3.2: Add the CSS custom property hook in globals.css**

In `globals.css`, find `.todayb-tasks-card` (line ~3204) and add `max-height` and flex layout:

```css
/* Before */
.todayb-tasks-card {
  padding: 20px 22px 12px;
}

/* After */
.todayb-tasks-card {
  padding:        20px 22px 12px;
  max-height:     var(--prossime-max-h, none);
  display:        flex;
  flex-direction: column;
  overflow:       hidden;
}
```

Also add the mobile override. Find the `@media (max-width: 860px)` block for `.todayb-layout` (line ~2985) and add inside it:

```css
@media (max-width: 860px) {
  .todayb-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  /* NEW: remove height constraint when columns are stacked */
  .todayb-tasks-card {
    max-height: none;
  }
}
```

- [ ] **Step 3.3: Verify**

In the browser:
1. Add enough tasks so the tasks card reaches the bottom of the day card — confirm it stops growing.
2. Resize the viewport — confirm max-height recalculates.
3. Toggle morning collapse on the timeline (if past 13:00) — confirm max-height recalculates.
4. Narrow viewport to ≤ 860px — confirm no height constraint.

---

## Task 4 — Internal scroll structure in Prossime cose

**Files:**
- Modify: `frontend/app/globals.css:3227-3334`

The JSX structure in `TodayNextTasksCard.tsx` is already correct (header → list or empty state → footer). We only need CSS changes to make it flex-scroll correctly.

- [ ] **Step 4.1: Add flex-shrink to card-header-row**

Find `.todayb-card-header-row` (line ~3208):

```css
/* Before */
.todayb-card-header-row {
  display:         flex;
  align-items:     center;
  justify-content: space-between;
  margin-bottom:   14px;
}

/* After */
.todayb-card-header-row {
  display:         flex;
  align-items:     center;
  justify-content: space-between;
  margin-bottom:   14px;
  flex-shrink:     0;
}
```

- [ ] **Step 4.2: Add flex-shrink to empty state**

Find `.todayb-tasks-empty` (line ~3221):

```css
/* Before */
.todayb-tasks-empty {
  font-size: 14px;
  color:     rgba(255, 255, 255, 0.50);
  margin:    0 0 12px;
}

/* After */
.todayb-tasks-empty {
  font-size:   14px;
  color:       rgba(255, 255, 255, 0.50);
  margin:      0 0 12px;
  flex-shrink: 0;
}
```

- [ ] **Step 4.3: Make the task list the scrolling region**

Find `.todayb-task-list` (line ~3227):

```css
/* Before */
.todayb-task-list {
  list-style:     none;
  padding:        0;
  margin:         0 0 4px;
  display:        flex;
  flex-direction: column;
  gap:            2px;
}

/* After */
.todayb-task-list {
  list-style:     none;
  padding:        0;
  margin:         0 0 4px;
  display:        flex;
  flex-direction: column;
  gap:            2px;
  flex:           1;
  min-height:     0;
  overflow-y:     auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
}

.todayb-task-list::-webkit-scrollbar       { width: 4px; }
.todayb-task-list::-webkit-scrollbar-track { background: transparent; }
.todayb-task-list::-webkit-scrollbar-thumb {
  background:    rgba(255, 255, 255, 0.25);
  border-radius: 2px;
}
```

Add the three `::-webkit-scrollbar` rules immediately after `.todayb-task-list { }`.

- [ ] **Step 4.4: Pin the footer**

Find `.todayb-tasks-footer` (line ~3309):

```css
/* Before */
.todayb-tasks-footer {
  display:     flex;
  align-items: center;
  gap:         16px;
  padding-top: 8px;
}

/* After */
.todayb-tasks-footer {
  display:     flex;
  align-items: center;
  gap:         16px;
  padding-top: 8px;
  flex-shrink: 0;
}
```

- [ ] **Step 4.5: Verify scroll behaviour**

In the browser:
1. Add 1 task — card is compact, no scroll.
2. Add 10+ tasks — scrollbar appears inside the card; header and "+ Aggiungi" remain visible.
3. Scroll the task list with mouse wheel and trackpad.
4. The card does not extend below the bottom edge of "La giornata".

---

## Task 5 — Task ordering: unfinished first, completed last

**Files:**
- Modify: `frontend/components/today/TodayNextTasksCard.tsx:45-99`

- [ ] **Step 5.1: Replace sliced display logic with full derived order**

The current component renders `visibleOpen.slice(0, 3)` then `visibleDone.slice(0, 2)`. Replace it with all tasks in group order.

Replace the entire component body logic (lines ~45-99) with:

```tsx
export function TodayNextTasksCard({ day }: { day: DayKey }) {
  const repo     = useRepository(getDailyRepository())
  const announce = useAnnounce()
  const tasks    = repo.listTasks(day)

  // Derived display order: all open (non-focus) first, then all done.
  // Source array is never mutated; task IDs and metadata are unchanged.
  const open         = tasks.filter(t => t.status === 'open' && !t.isFocus)
  const done         = tasks.filter(t => t.status === 'done')
  const displayTasks = [...open, ...done]

  const [showNew, setShowNew] = useState(false)

  function toggleTask(task: Task) {
    const isDone = task.status === 'done'
    const result = repo.setTaskDone(task.id, !isDone)
    if (!result.ok) announce(describeTaskError(result.error))
    else announce(isDone ? `Di nuovo in Da fare: ${task.title}` : `Fatto: ${task.title}`)
  }

  return (
    <section className="todayb-card todayb-tasks-card" aria-labelledby="todayb-tasks-title" data-today="tasks-card">
      <div className="todayb-card-header-row">
        <p id="todayb-tasks-title" className="todayb-label">Prossime cose</p>
        {done.length > 0 && (
          <span className="todayb-tasks-done-badge" aria-label={`${done.length} attività completate oggi`}>
            {plural(done.length)}
          </span>
        )}
      </div>

      {displayTasks.length === 0 ? (
        <p className="todayb-tasks-empty">Niente in lista per ora.</p>
      ) : (
        <ul className="todayb-task-list" aria-label="Prossime attività">
          {displayTasks.map(task => (
            <TodayTaskRow key={task.id} task={task} onToggle={() => toggleTask(task)} />
          ))}
        </ul>
      )}

      <div className="todayb-tasks-footer">
        <button
          type="button"
          className="todayb-tasks-add"
          onClick={() => setShowNew(true)}
        >
          + Aggiungi
        </button>
      </div>

      {showNew && (
        <NewTaskDialog day={day} onClose={() => setShowNew(false)} />
      )}
    </section>
  )
}
```

Changes from the original:
- `visibleOpen / visibleDone / remaining` → `displayTasks = [...open, ...done]`
- Single `<ul>` iterating `displayTasks`
- Removed `{remaining > 3 && <span className="todayb-tasks-see-all">...` (scroll handles overflow)
- `data-today="tasks-card"` already on the section (from Task 2)

- [ ] **Step 5.2: Remove unused `todayb-tasks-see-all` CSS**

In `globals.css`, find and delete these lines (line ~3331):

```css
/* DELETE these lines */
.todayb-tasks-see-all {
  font-size: 14px;
  color:     rgba(255, 255, 255, 0.50);
}
```

- [ ] **Step 5.3: Verify ordering behaviour**

In the browser:
1. Add 5 tasks. Mark tasks 2 and 4 as done. Confirm they move to the bottom.
2. Uncheck task 2. Confirm it returns above the done group.
3. Mark all tasks as done. Confirm all appear (not an empty card).
4. Keyboard: tab to a checkbox, press Space — focus is maintained in a sensible position.

- [ ] **Step 5.4: Run the existing task tests**

```bash
cd frontend && npx vitest run lib/today/task-repository.test.ts lib/today/daily-repository.test.ts
```

Expected: all pass. These tests cover task creation, `setTaskDone`, and status transitions in the repository layer.

---

## Task 6 — Improve quick-action panel readability

**Files:**
- Modify: `frontend/app/globals.css` — tray section (~3637) and new panel override block after line ~3717

The panel components (`EnergyActivities`, `CheckIn`, `VisualTimer`, `DiaryPanel`) use `.today-*` CSS classes designed for a light paper background. Inside `.todayb-tools-tray` (dark glass), these classes produce low contrast. The fix uses CSS scoping: `.todayb-tools-tray-inner .today-*` overrides only inside the tray without touching the light-background contexts elsewhere in the app.

- [ ] **Step 6.1: Darken the tray background and improve close button**

Find `.todayb-tools-tray[data-open]` (line ~3641):

```css
/* Before */
.todayb-tools-tray[data-open] {
  display:                   block;
  position:                  relative;
  background:                rgba(255, 255, 255, 0.07);
  backdrop-filter:           blur(20px);
  -webkit-backdrop-filter:   blur(20px);
  border-radius:             22px;
  padding:                   20px;
}

/* After */
.todayb-tools-tray[data-open] {
  display:                   block;
  position:                  relative;
  background:                rgba(10, 10, 30, 0.72);
  backdrop-filter:           blur(32px) saturate(140%);
  -webkit-backdrop-filter:   blur(32px) saturate(140%);
  border-radius:             22px;
  border:                    1px solid rgba(255, 255, 255, 0.14);
  padding:                   20px;
}
```

Find `.todayb-tools-tray-inner` (line ~3651):

```css
/* Before */
.todayb-tools-tray-inner {
  color: var(--text-primary);
}

/* After */
.todayb-tools-tray-inner {
  color: #f0f0f8;
}
```

Find `.todayb-tools-tray-close` (line ~3655):

```css
/* Before */
.todayb-tools-tray-close {
  position:        absolute;
  top:             12px;
  right:           12px;
  width:           40px;
  height:          40px;
  border:          none;
  background:      rgba(255, 255, 255, 0.10);
  color:           rgba(255, 255, 255, 0.8);
  border-radius:   50%;
  cursor:          pointer;
  display:         flex;
  align-items:     center;
  justify-content: center;
  transition:      background 150ms ease;
}

/* After */
.todayb-tools-tray-close {
  position:        absolute;
  top:             12px;
  right:           12px;
  width:           40px;
  height:          40px;
  border:          none;
  background:      rgba(255, 255, 255, 0.14);
  color:           #f0f0f8;
  border-radius:   50%;
  cursor:          pointer;
  display:         flex;
  align-items:     center;
  justify-content: center;
  transition:      background 150ms ease;
}
```

- [ ] **Step 6.2: Add scoped panel contrast overrides**

Append the following block at the end of `globals.css` (after the existing `@media (max-width: 600px)` tools block at line ~3717):

```css
/* ── Panel contrast overrides: .today-* inside the glass tray ──────────────
   The panel components (EnergyActivities, CheckIn, DiaryPanel) use .today-*
   classes designed for a light paper background. These overrides restore
   readability on the dark tray background without touching other contexts. */

/* Muted / secondary text */
.todayb-tools-tray-inner .today-muted,
.todayb-tools-tray-inner .today-scale-end {
  color: rgba(240, 240, 248, 0.72);
}

/* Scale / fieldset legend */
.todayb-tools-tray-inner .today-scale-legend {
  color: #f0f0f8;
}

/* Empty state */
.todayb-tools-tray-inner .today-empty {
  color: rgba(240, 240, 248, 0.65);
}

/* Confirm question text */
.todayb-tools-tray-inner .today-confirm-question {
  color: #f0f0f8;
}

/* Segmented control (energy level selector) */
.todayb-tools-tray-inner .today-segmented {
  background: rgba(255, 255, 255, 0.10);
}

.todayb-tools-tray-inner .today-segment {
  color: rgba(240, 240, 248, 0.80);
}

.todayb-tools-tray-inner .today-segment[data-checked] {
  background:  rgba(255, 255, 255, 0.90);
  color:       #1a1a2e;
  box-shadow:  0 1px 4px rgba(0, 0, 0, 0.30);
  font-weight: 800;
}

/* Activity list items */
.todayb-tools-tray-inner .today-activity {
  color:        #f0f0f8;
  border-color: rgba(255, 255, 255, 0.10);
}

/* Text input (new activity) */
.todayb-tools-tray-inner .today-input {
  background:  rgba(255, 255, 255, 0.10);
  border-color: rgba(255, 255, 255, 0.22);
  color:       #f0f0f8;
}

.todayb-tools-tray-inner .today-input::placeholder {
  color: rgba(240, 240, 248, 0.42);
}

/* Buttons (Aggiungi in energy form) */
.todayb-tools-tray-inner .today-btn {
  background:   rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.22);
  color:        #f0f0f8;
}

.todayb-tools-tray-inner .today-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.20);
}

.todayb-tools-tray-inner .today-btn--quiet {
  background: rgba(255, 255, 255, 0.08);
}

.todayb-tools-tray-inner .today-btn:disabled {
  opacity: 0.45;
}

/* Icon buttons (add-to-task, delete) */
.todayb-tools-tray-inner .today-icon-btn {
  color: rgba(240, 240, 248, 0.90);
}

.todayb-tools-tray-inner .today-icon-btn:hover {
  background: rgba(255, 255, 255, 0.15);
}

/* Text buttons (Cancella le risposte) */
.todayb-tools-tray-inner .today-text-btn {
  color: rgba(240, 240, 248, 0.80);
}

.todayb-tools-tray-inner .today-text-btn:hover {
  color: #f0f0f8;
}

/* Check-in dots */
.todayb-tools-tray-inner .today-dot {
  border-color: rgba(255, 255, 255, 0.22);
}

.todayb-tools-tray-inner .today-dot[data-checked] {
  border-color: #ffffff;
  box-shadow:   0 0 0 2px rgba(255, 255, 255, 0.35);
}

/* Diary textarea — replace paper background with glass style */
.todayb-tools-tray-inner .today-diary-input {
  background-color:  rgba(255, 255, 255, 0.10);
  background-image:  none;
  border-color:      rgba(255, 255, 255, 0.22);
  color:             #f0f0f8;
  font-family:       var(--font-sans, inherit);
  font-size:         1rem;
  line-height:       1.6;
}

.todayb-tools-tray-inner .today-diary-input::placeholder {
  color: rgba(240, 240, 248, 0.42);
}
```

- [ ] **Step 6.3: Verify contrast across panels**

Open each panel in the browser with the default palette and "Notte e lavanda" palette:

- **Energia**: level selector labels readable; selected level clearly highlighted; activity list text visible; "Aggiungi attività" input and button readable.
- **Umore**: "bassa"/"alta"/"giù"/"su" labels visible; scale dots have clear selected state; muted helper text legible.
- **Timer**: time digits, preset buttons, and status labels already use `var(--text-primary)` / white — confirm they remain readable with the new darker tray.
- **Pensieri**: textarea has visible background, readable text and placeholder; helper text legible.
- Close button: clearly visible.

---

## Task 7 — Verification: typecheck, tests, production build

**Files:** None (read-only verification)

- [ ] **Step 7.1: TypeScript check**

```bash
cd frontend && npx tsc --noEmit
```

Expected output: `(empty)` — no errors, no warnings. If errors appear, fix them before continuing.

- [ ] **Step 7.2: Run all tests**

```bash
cd frontend && npx vitest run
```

Expected: all tests pass. No test file covers the ResizeObserver hook (it uses browser layout APIs not available in jsdom), but all existing repository and component tests must pass.

If `VisualTimer.test.tsx` tests fail, check whether the chip label change affected any test string matching the word "Timer" — the test file imports `VisualTimer` and `Hourglass` directly (not through `TodayToolsRow`), so no failure is expected.

- [ ] **Step 7.3: Production build**

```bash
cd frontend && npm run build
```

Expected: build completes with no errors. Warnings about large bundle sizes are acceptable.

- [ ] **Step 7.4: Manual verification checklist**

Open the app and verify all 14 scenarios from the spec:

1. Zero tasks → compact card, no scrollbar.
2. 1–2 tasks → natural height.
3. 3–8 tasks → card grows; stops at day-card bottom.
4. 10+ tasks → internal scrollbar; card does not overflow.
5. Check a task → moves to done group at bottom.
6. Uncheck a done task → returns to open group.
7. Mixed states → all tasks visible, correct order.
8. Resize desktop viewport → max-height recalculates.
9. Collapse morning hours (if past 13:00) → day card shrinks → max-height recalculates.
10. Narrow viewport ≤ 860px → no height constraint on tasks card.
11. Quick-action chips form full-width row on desktop.
12. "Timer" chip has compact label (not "Timer visivo").
13. All four panels have readable text and UI on both default and "Notte e lavanda" palettes.
14. No clipping, overlapping, or inaccessible tasks.

---

## Self-review

**Spec coverage:**
- §1 Full-width row + chip rename → Task 1 ✓
- §2 Max-height ResizeObserver → Tasks 2, 3 ✓
- §3 Internal scroll structure → Task 4 ✓
- §4 Task ordering → Task 5 ✓
- §5 Scroll behaviour after completing → handled by natural re-render in Task 5; no programmatic scroll needed ✓
- §6 Responsive layout → Task 3 Step 3.2 (mobile override), Task 1 Step 1.2 (grid-column no-op on mobile) ✓
- §7 Panel readability → Task 6 ✓
- §8 Verification → Task 7 ✓
- §9 Scope restrictions → no storage/backend/branch changes in any task ✓

**Placeholder scan:** No TBDs. All code steps contain complete code.

**Type consistency:** `displayTasks` replaces `visibleOpen`/`visibleDone`/`remaining` consistently throughout Task 5. `data-today` attribute used in Tasks 2–3 with matching selectors.
