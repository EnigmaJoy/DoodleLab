# CalendarView SRP Refactor

**Date:** 2026-11-07  
**Scope:** `frontend/components/CalendarView.tsx` (714 lines → ~100 lines)  
**Goal:** Apply Single Responsibility Principle — separate logic from presentation, extract sub-components into their own files.

---

## Problem

`CalendarView.tsx` has 7 distinct responsibilities in one file:
- Local SVG icons
- `GroupChip` sub-component
- `GroupItemCard` sub-component (already exported, shared with `DayTimeline`)
- `GroupDetailPanel` sub-component
- `TimelinePanel` sub-component
- Month navigation + keyboard handling logic
- Overlay state + focus management logic

The result is a 714-line file where rendering, state, and business logic are mixed together.

---

## Design

### New file structure

```
frontend/
  components/
    calendar/
      icons.tsx             # LayersIcon, GridIcon, CloseIcon
      GroupItemCard.tsx     # exported — also consumed by DayTimeline
      GroupDetailPanel.tsx  # imports CloseIcon, GroupItemCard
      TimelinePanel.tsx     # imports icons, GroupChip (local), GroupItemCard
    CalendarView.tsx        # ~100 lines — orchestration only
  lib/
    hooks/
      use-calendar-navigation.ts
      use-calendar-overlay.ts
```

---

### `components/calendar/icons.tsx`

Exports: `LayersIcon`, `GridIcon`, `CloseIcon`.  
These are purely presentational SVG components local to the calendar feature. No props beyond `size`/`color`.

---

### `components/calendar/GroupItemCard.tsx`

Extracted from `CalendarView.tsx` lines 97–209.  
Pure presentational component — no state, no side effects.  
Props: `{ item: CalendarItem, onDelete?: () => void }`.  
**Import path update required:** `DayTimeline.tsx` currently imports `GroupItemCard` from `@/components/CalendarView` → must be updated to `@/components/calendar/GroupItemCard`.

---

### `components/calendar/GroupDetailPanel.tsx`

Extracted from lines 211–259.  
Responsibility: render the slide-in panel listing all items in a calendar group.  
Imports `GroupItemCard`, `CloseIcon`.  
Props: unchanged from current interface.  
Contains one `useEffect` that closes the panel if `items` becomes empty — this stays here as it is view-level behavior.

---

### `components/calendar/TimelinePanel.tsx`

Extracted from lines 261–374.  
Responsibility: render the hourly timeline panel for a selected day.  
`GroupChip` stays as an unexported local component inside this file (only used here).  
Imports `LayersIcon`, `GridIcon`, `CloseIcon` from `./icons`.  
Props: unchanged from current interface.

---

### `lib/hooks/use-calendar-navigation.ts`

Responsibility: month grid state and keyboard navigation.

**State managed:**
- `year`, `month`
- `focusedDate`
- `dayRefs` (ref map for grid cells)

**Logic managed:**
- `cells` computation (empty prefix + day numbers + trailing fill)
- `handlePrev()`, `handleNext()`, `goToToday()`
- `handleGridKeyDown()` — the full arrow/Home/End/PageUp/PageDown/Enter keyboard handler

**Exposed interface:**
```ts
{
  year, month, focusedDate, cells, today,
  dayRefs,
  setFocusedDate,
  handlePrev, handleNext, goToToday,
  handleGridKeyDown,
}
```

---

### `lib/hooks/use-calendar-overlay.ts`

Responsibility: overlay and focus management.

**Parameters:** `{ dayRefs: React.MutableRefObject<Map<string, HTMLButtonElement>>, returnFocus: (el?: HTMLElement | null) => void }`

**State managed:**
- `selectedDate`, `openGroupId`

**Refs managed:**
- `overlayCloseRef`, `groupCloseRef`, `chipRefs`, `timelinePanelRef`, `groupPanelRef`

**Logic managed:**
- `useEffect` to focus overlay close button on open
- `useEffect` to focus group close button on group open
- Escape key handler (`useEffect` + `document.addEventListener`)
- `openDay(ds)`, `closeOverlay()`, `openGroup(gid)`, `closeGroup()`, `handleBackdropClick()`

**Exposed interface:**
```ts
{
  selectedDate, openGroupId,
  overlayCloseRef, groupCloseRef, chipRefs, timelinePanelRef, groupPanelRef,
  openDay, closeOverlay, openGroup, closeGroup, handleBackdropClick,
}
```

---

### `CalendarView.tsx` after refactor

Responsibility: compose hooks and render the full screen. ~100 lines.

```tsx
export function CalendarView() {
  const returnFocus = useFocusReturn()
  const calRepo     = useRepository(getCalendarRepository())
  const nav         = useCalendarNavigation()
  const overlay     = useCalendarOverlay({ dayRefs: nav.dayRefs, returnFocus })

  function handleDayClick(ds: string) {
    overlay.openDay(ds)
    nav.setFocusedDate(ds)
  }

  // derive overlay data from repo
  const overlayItems     = overlay.selectedDate ? calRepo.getItemsForDate(overlay.selectedDate) : []
  const overlayGroups    = overlay.selectedDate ? calRepo.getGroupsForDate(overlay.selectedDate) : new Map()
  const openGroupItems   = overlay.openGroupId  ? (overlayGroups.get(overlay.openGroupId) ?? []) : []

  return ( /* AppHeader + grid + overlay panels */ )
}
```

The `handleDayClick` function intentionally lives in `CalendarView` because it coordinates two independent hooks — this is the correct place for cross-hook composition.

---

## Constraints

- **Zero behavior change** — this is a pure structural refactor. No logic is added or removed.
- **No new abstractions** — `GroupChip` stays local to `TimelinePanel`; no new shared utilities.
- All existing CSS class names, aria attributes, and event handlers remain identical.

---

## Files changed

| Action | File |
|--------|------|
| Create | `components/calendar/icons.tsx` |
| Create | `components/calendar/GroupItemCard.tsx` |
| Create | `components/calendar/GroupDetailPanel.tsx` |
| Create | `components/calendar/TimelinePanel.tsx` |
| Create | `lib/hooks/use-calendar-navigation.ts` |
| Create | `lib/hooks/use-calendar-overlay.ts` |
| Update | `components/CalendarView.tsx` |
| Update | `components/today/DayTimeline.tsx` (import path for GroupItemCard) |
