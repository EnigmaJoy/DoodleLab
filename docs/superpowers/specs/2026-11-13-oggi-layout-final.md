# Oggi — Final Layout Specification

**Date:** 2026-11-13  
**Status:** Approved by Grace

---

## 1. Scope

Changes are limited to the Oggi (Today) screen. No backend, auth, Calendar, Lavagna, or storage changes. No git operations without explicit approval.

Files expected to change:
- `frontend/components/today/TodayView.tsx`
- `frontend/components/today/TodayNextTasksCard.tsx`
- `frontend/components/today/TodayToolsRow.tsx`
- `frontend/app/globals.css` (Oggi CSS section only)
- `frontend/components/today/EnergyActivities.tsx` (panel contrast)
- `frontend/components/today/CheckIn.tsx` (panel contrast)
- `frontend/components/today/VisualTimer.tsx` (panel contrast)
- `frontend/components/today/DiaryPanel.tsx` (panel contrast)

---

## 2. Full-width Quick-Action Row (Option B — Final)

### Current state
`TodayToolsRow` is the third child of `.todayb-layout` (a 2-column CSS grid). Without `grid-column` placement it falls into column 1 of the second row — it does NOT span the full width.

### Required change
Add `grid-column: 1 / -1` to `.todayb-tools-section` so it always spans both columns on desktop.

The row appears immediately below the taller of the two columns, separated by the grid's existing `gap: 24px`. No `margin-top` override needed.

```css
/* globals.css */
.todayb-tools-section {
  grid-column: 1 / -1;   /* NEW: span both columns */
  display: flex;
  flex-direction: column;
  gap: 12px;
}
```

On mobile (`max-width: 860px`) the grid collapses to 1 column, so `grid-column: 1 / -1` is a no-op — no breakpoint override needed.

### Chip label change
In `TodayToolsRow.tsx`, change the label for `timer` from `'Timer visivo'` to `'Timer'`. All other chips, icons, and functionality are unchanged.

```ts
{ id: 'timer', label: 'Timer', Icon: HourglassIcon },
```

### Chip layout
`.todayb-tools-grid` already uses `grid-template-columns: repeat(4, 1fr); gap: 12px` — this gives equal distribution. No changes needed. Mobile breakpoint (`max-width: 600px`) already wraps to 2 columns.

---

## 3. Max-Height for "Prossime cose" — ResizeObserver Approach

### Requirement
`max-height` of `TodayNextTasksCard` = `bottom_of_day_card − top_of_tasks_card`.  
No arbitrary pixel value. Recalculates on: viewport resize, day-card height change, left-column card height change.

### Implementation

**In `TodayView.tsx`:**

Add a `useEffect` (re-runs when `displayedDay` changes) that:
1. Queries the day-card container (`[data-today="day-card"]`) and tasks card (`[data-today="tasks-card"]`).
2. Creates a single `ResizeObserver` observing both the day card and the left column (`[data-today="col-left"]`).
3. In the callback, computes `max = dayCard.getBoundingClientRect().bottom − tasksCard.getBoundingClientRect().top` and sets `tasksCard.style.setProperty('--prossime-max-h', max + 'px')`.
4. Skips the update if `max ≤ 0` (layout not yet painted).
5. Calls `disconnect()` on cleanup.

**Avoid feedback loops:**  
The observer watches the day card and the left column, NOT the tasks card itself. Changing `max-height` on the tasks card does not trigger the observer.

**Data attributes to add:**
- `.todayb-col-left` div → `data-today="col-left"`
- `TodayDayTimeline`'s outer wrapper element → `data-today="day-card"`
- `TodayNextTasksCard`'s `<section>` → `data-today="tasks-card"`

**CSS in globals.css:**
```css
.todayb-tasks-card {
  max-height: var(--prossime-max-h, none);  /* NEW */
  display: flex;           /* NEW */
  flex-direction: column;  /* NEW */
  overflow: hidden;        /* NEW — card itself does not scroll */
}
```

### Responsive override
On mobile (single-column stacked layout, `max-width: 860px`), the height constraint does not apply. Remove it:

```css
@media (max-width: 860px) {
  .todayb-tasks-card {
    max-height: none;
  }
}
```

Also, in the `TodayView` `useEffect`, skip setting the CSS variable when the viewport width is ≤ 860px (guard with `window.innerWidth`), or simply let the CSS override take precedence.

---

## 4. Internal Vertical Scrolling

### Structure

`TodayNextTasksCard` becomes a flex column. All elements except the task list are `flex-shrink: 0` (always visible). The task list is the only scrolling region.

```
<section class="todayb-card todayb-tasks-card" data-today="tasks-card">
  ├── <div class="todayb-card-header-row">   flex-shrink: 0
  ├── <ul class="todayb-task-list">          flex: 1; min-height: 0; overflow-y: auto
  └── <div class="todayb-tasks-footer">      flex-shrink: 0
```

**Empty state:** When there are no tasks, `<p class="todayb-tasks-empty">` sits inside the scroll area and is always visible (no overflow).

**CSS additions:**
```css
.todayb-card-header-row,
.todayb-tasks-footer,
.todayb-tasks-empty {
  flex-shrink: 0;
}

.todayb-task-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  /* Subtle scrollbar */
  scrollbar-width: thin;
  scrollbar-color: rgba(255,255,255,0.25) transparent;
}

.todayb-task-list::-webkit-scrollbar        { width: 4px; }
.todayb-task-list::-webkit-scrollbar-track  { background: transparent; }
.todayb-task-list::-webkit-scrollbar-thumb  {
  background: rgba(255,255,255,0.25);
  border-radius: 2px;
}
```

Scrolling must work with mouse wheel, trackpad, and touch. No `overflow: hidden` on the list.

---

## 5. Task Ordering: Unfinished First, Completed Last

### Current state
`TodayNextTasksCard` renders `visibleOpen.slice(0, 3)` then `visibleDone.slice(0, 2)`. This introduces an arbitrary 3/2 display cap.

### Required change
Remove the slice limits. Show ALL tasks in both groups:

```tsx
const open = tasks.filter(t => t.status === 'open' && !t.isFocus)
const done = tasks.filter(t => t.status === 'done')

// Display order: all open first, then all done
// (derived, not stored — do not reorder the source array)
const displayTasks = [...open, ...done]
```

Render `displayTasks` as a single `<ul>`. Remove the `remaining > 3` "Vedi tutte" counter (the internal scroll now handles overflow).

**Keys:** Use `task.id` as the React key — already in use, no change needed.

**Completed-state styling:** The existing `data-done` attribute on `<li>` already drives the strikethrough/opacity visual. Confirm it is not purely opacity-based (would make text hard to read in some palettes).

---

## 6. Scroll Behaviour After Completing a Task

When a task is checked:
1. React re-renders with the new `displayTasks` order (open first, done last).
2. The completed task moves to the done group at the bottom.
3. No programmatic scroll occurs unless the focused item moves out of the visible area.
4. Respect `prefers-reduced-motion` — no animated slide transitions by default.

If a subtle transition is desired for discoverability, apply it only when `prefers-reduced-motion: no-preference`:

```css
@media (prefers-reduced-motion: no-preference) {
  .todayb-task-row {
    transition: opacity 150ms ease;
  }
}
```

Do NOT use `useLayoutEffect` to scroll the list — that risks page jumps. Let the browser handle natural rendering.

---

## 7. Quick-Action Panel Readability

### Problem
Current tray background (`rgba(255,255,255,0.07)`, `blur(20px)`) renders insufficient contrast against the gradient background, especially in "Notte e lavanda" and other dark palettes.

### Target
WCAG AA: ≥ 4.5:1 for normal text, ≥ 3:1 for meaningful UI boundaries.

### CSS changes (globals.css — `.todayb-tools-tray[data-open]`)

```css
.todayb-tools-tray[data-open] {
  background: rgba(10, 10, 30, 0.72);     /* was: rgba(255,255,255,0.07) */
  backdrop-filter: blur(32px) saturate(140%);
  border: 1px solid rgba(255, 255, 255, 0.15);
  /* … existing border-radius, padding … */
}

.todayb-tools-tray-inner {
  color: #f0f0f8;    /* near-white, high contrast on dark background */
}
```

### Component-level contrast improvements

Each panel component must meet contrast requirements. Changes are CSS-only where possible; className additions where needed.

**Shared pattern for all four panels:**
- Primary labels (e.g., "Energia bassa"): `color: #f0f0f8`
- Secondary / helper text: `color: rgba(240, 240, 248, 0.75)`
- Segmented control / radio label (unselected): `color: rgba(240, 240, 248, 0.65)`; border `rgba(255,255,255,0.20)`
- Segmented control (selected): `background: rgba(255,255,255,0.22)`; `color: #ffffff`; border `rgba(255,255,255,0.45)`
- Close button (`.todayb-tools-tray-close`): `color: #f0f0f8`; hover `background: rgba(255,255,255,0.18)`

**CheckIn.tsx — scale labels ("giù" / "su", 1–5 dots):**
Ensure label text uses `color: rgba(240, 240, 248, 0.80)` and selected dot has visible fill.

**EnergyActivities.tsx — level selector buttons and activity list:**
Activity items use `color: #f0f0f8`; "Aggiungi attività" input border and placeholder must be visible.

**VisualTimer.tsx — time display, preset buttons, state labels:**
Timer digits: `color: #ffffff`. Preset buttons unselected: `background: rgba(255,255,255,0.08)`; selected: `rgba(255,255,255,0.22)`. Finished-state text: clearly readable.

**DiaryPanel.tsx — textarea and helper text:**
Textarea `background: rgba(255,255,255,0.08)`; `color: #f0f0f8`; `border: 1px solid rgba(255,255,255,0.20)`. Placeholder `color: rgba(240,240,248,0.45)`.

All eight palettes must pass. Verify "Notte e lavanda" (palette 7 or 8) specifically since it has the darkest gradient start.

---

## 8. Responsive Layout

| Breakpoint | Behaviour |
|---|---|
| `> 860px` | Two-column grid. Max-height constraint active. Quick-action row full-width (`grid-column: 1/-1`). |
| `≤ 860px` | Single column. `max-height: none` on tasks card. Quick-action row spans the full (single) column. |
| `≤ 600px` | Quick-action grid wraps to 2 columns. Min touch target 44×44px preserved. |

No horizontal overflow. No scroll traps. No nested-scroll conflicts on mobile.

If the calculated `--prossime-max-h` value would leave less than ~200px of usable height (e.g. at 860px breakpoint boundary), the CSS media query override takes precedence and the constraint is removed.

---

## 9. Verification Scenarios

1. Zero tasks: compact card, no internal scroll.
2. 1–2 tasks: natural height, no scroll.
3. Growing tasks: card expands until it reaches bottom of day card.
4. Many tasks: internal scrollbar appears, card does not extend further.
5. Complete a task → it moves to done group at bottom; scroll position preserved.
6. Undo completion → task returns to open group at top.
7. Mixed states: all tasks accessible, correct order.
8. Resize desktop viewport: max-height recalculates.
9. Day card changes height (morning collapse toggles): max-height recalculates.
10. Mobile stacked layout: no height constraint on tasks card.
11. Quick-action chips form full-width row (desktop).
12. "Timer" chip shows correct compact label.
13. All four panels readable (target contrast verified).
14. No clipping, overlapping, jumping, or inaccessible tasks.
15. Typecheck passes, production build passes, existing tests pass.

---

## 10. What Does NOT Change

- Task data types (`Task`, `DayKey`, status values)
- Repository API and persistence
- Timer behaviour and state
- Focus card, Now card, timeline interactions
- Drag-and-drop in timeline
- Backend, OAuth, Calendar, Lavagna
- Git history (no staging/commits/pushes without explicit approval)
