# DayTimeline SRP Refactor

**Date:** 2026-11-07  
**Scope:** `frontend/components/today/DayTimeline.tsx` (583 lines → ~130 lines)  
**Goal:** Extract the drag/gesture system and sub-components into focused units.

---

## Problem

`DayTimeline.tsx` has 5 responsibilities in one file:
- Gesture pipeline (press, drag, drop, auto-scroll, feedback) — ~180 lines
- Dialog management (open/close with focus restoration)
- `EntryContent` sub-component
- `EntryDialog` sub-component
- Main rendering + data assembly

---

## Design

### New file structure

```
frontend/
  components/
    today/
      EntryContent.tsx          # renders event / reminder / note entries
      EntryDialog.tsx           # modal detail dialog for calendar items
      DayTimeline.tsx           # ~130 lines — orchestration + render
  lib/
    hooks/
      use-drag-interaction.ts   # ~170 lines — full gesture + drag system
```

---

### `lib/hooks/use-drag-interaction.ts`

Responsibility: own the entire pointer-based interaction system for the timeline grid.

**Creates internally:**
- `gridRef: React.RefObject<HTMLDivElement>` — attached to the grid element
- `scrollRef: React.RefObject<HTMLDivElement>` — attached to the scroll container
- `press` ref — gesture state machine
- `dragRef` — synchronous mirror of drag state for pointer handlers
- `suppressClick` ref

**State managed:**
- `drag: Drag | null`
- `ghost: number | null`
- `feedbackState` — version-gated feedback message

**Parameters:**
```ts
interface UseDragInteractionOptions {
  day:      DayKey
  repo:     ReturnType<typeof getDailyRepository>   // already-resolved repository
  announce: (msg: string) => void
}
```

**Returned interface:**
```ts
{
  drag:            Drag | null
  ghost:           number | null
  feedback:        string           // version-gated, empty when stale
  gridRef:         React.RefObject<HTMLDivElement>
  scrollRef:       React.RefObject<HTMLDivElement>
  suppressClick:   React.MutableRefObject<boolean>
  onPointerDown:   (e: React.PointerEvent) => void
  onPointerMove:   (e: React.PointerEvent) => void
  onPointerUp:     (e: React.PointerEvent) => void
  onPointerCancel: (e: React.PointerEvent) => void
}
```

**Logic moved in (verbatim, no behavioral change):**
`minuteAt`, `feed`, `clearTimer`, `onPointerDown`, `onPointerMove`, `onPointerUp`, `onPointerCancel`, `activate`, `startDrag`, `updateDrag`, `autoScroll`, `finish`, scroll `useLayoutEffect`, touch-block `useEffect`.

---

### `components/today/EntryContent.tsx`

Extracted from `DayTimeline.tsx` lines 501–537.  
Pure render function — no state, no side effects.  
Props: `{ entry: Exclude<TimelineEntry, BlockTimelineEntry> }`.  
Imports: `CalendarIcon`, `BellIcon`, `NoteIcon` from `./icons`, `formatTime` from `@/lib/day`, `rangeLabel` utility (moved here or re-exported).

---

### `components/today/EntryDialog.tsx`

Extracted from `DayTimeline.tsx` lines 540–583.  
Responsibility: modal dialog showing a read-only calendar item detail with delete action.  
Props: `{ entry: TimelineEntry; onClose: () => void }`.  
Imports: `GroupItemCard` from `@/components/calendar/GroupItemCard`, `ConfirmAction`, `useModal` from `./shared`.

---

### `DayTimeline.tsx` after refactor

Responsibility: assemble data, coordinate hooks, render the section.

```tsx
export function DayTimeline({ day, isToday, now }: Props) {
  const repo    = useRepository(getDailyRepository())
  const calRepo = useRepository(getCalendarRepository())
  const announce = useAnnounce()

  const { timed, untimed } = buildTimeline(calRepo.getItemsForDate(day), repo.listTimeBlocks(day))
  const lanes   = layoutLanes(timed)
  const nowMin  = minutesOfDay(now)
  const isPastDay = day < toDayKey(now)

  const interaction = useDragInteraction({ day, repo, announce })

  const [dialog, setDialog]     = useState<DialogState | null>(null)
  const addBlockRef              = useRef<HTMLButtonElement>(null)
  const orderAtOpen              = useRef<string[]>([])

  function openBlockActions(blockId: string) { ... }   // unchanged
  function closeBlockActions(blockId: string) { ... }  // uses interaction.gridRef

  function onGripKey(...) { ... }  // unchanged — 15 lines, stays here

  const liveMessage = interaction.drag?.error ? `...` : interaction.feedback

  return ( /* JSX using interaction.gridRef, interaction.scrollRef, etc. */ )
}
```

---

## Key decisions

- **`gridRef` and `scrollRef` are created inside the hook** — they are implementation details of the interaction system, not the component's concern. The component just attaches them.
- **`closeBlockActions` stays in `DayTimeline`** — it uses `interaction.gridRef` to restore focus after a block deletion; at 15 lines it doesn't warrant its own hook.
- **`onGripKey` stays in `DayTimeline`** — it's a 15-line keyboard alternative that directly calls the repo. No drag state needed.
- **`rangeLabel` utility** — currently a module-level function in `DayTimeline.tsx`, used by both `EntryContent` and `DayTimeline`. Moves to `EntryContent.tsx` and is re-exported, or moved to `lib/today/timeline.ts` if it fits there.

---

## Files changed

| Action | File |
|--------|------|
| Create | `lib/hooks/use-drag-interaction.ts` |
| Create | `components/today/EntryContent.tsx` |
| Create | `components/today/EntryDialog.tsx` |
| Update | `components/today/DayTimeline.tsx` |

## Constraints

- **Zero behavior change** — pure structural refactor.
- All CSS classes, aria attributes, and event handler logic remain identical.
