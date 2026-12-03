# Oggi Header Layout Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the Oggi page header overflow on mobile by moving the date string to a new `trailingMeta` slot that renders in the header grid's right column (desktop) or a dedicated second row (mobile).

**Architecture:** Add a new optional `trailingMeta` prop to `AppHeader`. On desktop it auto-places into grid column 3 (between viewControl and actions). On mobile (`≤499px`) it moves to explicit grid row 2, spanning full width. Change fixed `height` to `min-height` on the header root so it expands for the second row. Wire `TodayView` to pass the date as `trailingMeta` instead of `meta`. The `meta` prop is preserved for other consumers.

**Tech Stack:** React 19, TypeScript, CSS Modules, Vitest + React Testing Library

---

## File Map

| File | Change |
|---|---|
| `frontend/design-system/AppHeader.tsx` | Add `trailingMeta?: string` prop; render `<span>` between viewControl and actions |
| `frontend/design-system/AppHeader.module.css` | `height` → `min-height`; new `.trailingMeta` rule; mobile second-row override |
| `frontend/components/today/TodayView.tsx` | Rename `meta=` → `trailingMeta=` (one line) |
| `frontend/design-system/AppHeader.test.tsx` | Add tests 11 and 12 for `trailingMeta` |

---

### Task 1: Add `trailingMeta` prop to AppHeader — tests first, then implementation

**Files:**
- Modify: `frontend/design-system/AppHeader.test.tsx` (add tests 11–12)
- Modify: `frontend/design-system/AppHeader.tsx` (prop + JSX)
- Modify: `frontend/design-system/AppHeader.module.css` (height + new rules)

---

- [ ] **Step 1: Add two failing tests to AppHeader.test.tsx**

Open `frontend/design-system/AppHeader.test.tsx`. After the closing brace of test `10.` (line 122), before the final `})` that closes the `describe` block (line 123), insert:

```tsx
  it('11. trailingMeta renders when provided', () => {
    setup({ trailingMeta: 'venerdì 13 novembre' })
    expect(screen.getByText('venerdì 13 novembre')).toBeTruthy()
  })

  it('12. trailingMeta is not rendered when not provided', () => {
    setup({})
    expect(screen.queryByText('venerdì 13 novembre')).toBeNull()
  })
```

The full end of the describe block should look like:

```tsx
  it('11. trailingMeta renders when provided', () => {
    setup({ trailingMeta: 'venerdì 13 novembre' })
    expect(screen.getByText('venerdì 13 novembre')).toBeTruthy()
  })

  it('12. trailingMeta is not rendered when not provided', () => {
    setup({})
    expect(screen.queryByText('venerdì 13 novembre')).toBeNull()
  })
})
```

---

- [ ] **Step 2: Run tests to verify tests 11 and 12 fail**

```bash
cd frontend && npx vitest run design-system/AppHeader.test.tsx
```

Expected: tests 1–10 PASS, test 11 FAIL ("Unable to find an element with the text: venerdì 13 novembre"), test 12 may pass trivially (no prop → no render).

---

- [ ] **Step 3: Add `trailingMeta` to AppHeaderProps interface in AppHeader.tsx**

In `frontend/design-system/AppHeader.tsx`, the `AppHeaderProps` interface currently ends at line 47:

```tsx
export interface AppHeaderProps {
  returnVariant:  ReturnVariant
  onMenuOpen?:    () => void
  title:          string
  meta?:          string
  subtitle?:      string
  viewControl?:   ViewControl
  actions?:       ActionItem[]
  titleLive?:     boolean
  subtitleLive?:  boolean
}
```

Replace with (add `trailingMeta?` after `subtitle?`):

```tsx
export interface AppHeaderProps {
  returnVariant:  ReturnVariant
  onMenuOpen?:    () => void
  title:          string
  meta?:          string
  subtitle?:      string
  trailingMeta?:  string
  viewControl?:   ViewControl
  actions?:       ActionItem[]
  titleLive?:     boolean
  subtitleLive?:  boolean
}
```

---

- [ ] **Step 4: Destructure `trailingMeta` in the component function**

In `frontend/design-system/AppHeader.tsx`, the component function destructuring (lines 65–75) currently reads:

```tsx
export function AppHeader({
  returnVariant,
  onMenuOpen,
  title,
  meta,
  subtitle,
  viewControl,
  actions,
  titleLive,
  subtitleLive,
}: AppHeaderProps) {
```

Replace with:

```tsx
export function AppHeader({
  returnVariant,
  onMenuOpen,
  title,
  meta,
  subtitle,
  trailingMeta,
  viewControl,
  actions,
  titleLive,
  subtitleLive,
}: AppHeaderProps) {
```

---

- [ ] **Step 5: Insert the trailingMeta JSX slot between viewControl and actions**

In `frontend/design-system/AppHeader.tsx`, find the comment `{/* Slot D — Actions */}` (around line 154). Insert a new slot block immediately before it:

Before:
```tsx
        {/* Slot D — Actions */}
        {actions && actions.length > 0 && (
```

After:
```tsx
        {/* Slot C.5 — Trailing meta */}
        {trailingMeta && (
          <span className={styles.trailingMeta} aria-label={trailingMeta}>
            {trailingMeta}
          </span>
        )}

        {/* Slot D — Actions */}
        {actions && actions.length > 0 && (
```

---

- [ ] **Step 6: Update AppHeader.module.css — fix fixed height on desktop**

In `frontend/design-system/AppHeader.module.css`, the `.root` rule currently has (line 14):

```css
  height:      76px;
```

Replace that single line with:

```css
  min-height:  76px;
  height:      auto;
```

---

- [ ] **Step 7: Update AppHeader.module.css — fix fixed height on mobile**

In `frontend/design-system/AppHeader.module.css`, the mobile block currently reads (lines 42–48):

```css
@media (max-width: 499px) {
  .root {
    height:  64px;
    padding: 0 16px;
    gap:     8px;
  }
}
```

Replace with:

```css
@media (max-width: 499px) {
  .root {
    grid-template-columns: auto 1fr auto;
    min-height:  64px;
    height:      auto;
    padding:     8px 16px;
    gap:         4px 8px;
  }
}
```

---

- [ ] **Step 8: Add the desktop `.trailingMeta` rule to AppHeader.module.css**

After the closing brace of the `@media (max-width: 499px)` block (currently line 48), add:

```css
/* ── Slot C.5 — Trailing meta ───────────────────────────── */

.trailingMeta {
  font-size:     0.9375rem;
  font-weight:   600;
  opacity:       0.75;
  white-space:   nowrap;
  overflow:      hidden;
  text-overflow: ellipsis;
  min-width:     0;
  text-align:    right;
}

@media (max-width: 499px) {
  .trailingMeta {
    grid-row:       2;
    grid-column:    1 / -1;
    text-align:     left;
    font-size:      0.8125rem;
    padding-bottom: 4px;
  }
}
```

---

- [ ] **Step 9: Run tests to verify tests 11 and 12 now pass**

```bash
cd frontend && npx vitest run design-system/AppHeader.test.tsx
```

Expected: all 12 tests PASS. If any existing test (1–10) fails, the CSS module change did not affect them — investigate before continuing.

---

### Task 2: Wire TodayView + verify

**Files:**
- Modify: `frontend/components/today/TodayView.tsx` (line 178)

---

- [ ] **Step 1: Replace `meta=` with `trailingMeta=` in TodayView.tsx**

In `frontend/components/today/TodayView.tsx`, the `AppHeader` call currently reads (around line 175–187):

```tsx
        <AppHeader
          returnVariant="menu"
          onMenuOpen={() => router.replace('/?view=menu')}
          meta={displayedDay ? formatDayHeading(displayedDay) : undefined}
          title="Oggi"
          subtitle="Una cosa alla volta"
          actions={[{
            kind:    'icon',
            label:   'Calendario',
            icon:    <CalendarIcon size={20} />,
            onClick: () => router.push('/calendar'),
          }]}
        />
```

Replace `meta=` with `trailingMeta=`:

```tsx
        <AppHeader
          returnVariant="menu"
          onMenuOpen={() => router.replace('/?view=menu')}
          trailingMeta={displayedDay ? formatDayHeading(displayedDay) : undefined}
          title="Oggi"
          subtitle="Una cosa alla volta"
          actions={[{
            kind:    'icon',
            label:   'Calendario',
            icon:    <CalendarIcon size={20} />,
            onClick: () => router.push('/calendar'),
          }]}
        />
```

---

- [ ] **Step 2: Run TypeScript type check**

```bash
cd frontend && npx tsc --noEmit
```

Expected: zero errors. The `meta` prop is still valid on `AppHeaderProps` (other pages may use it); `trailingMeta` is the new optional prop now used by TodayView.

---

- [ ] **Step 3: Run the full test suite**

```bash
cd frontend && npx vitest run
```

Expected: all tests pass, including:
- `design-system/AppHeader.test.tsx` — 12 tests
- `components/today/VisualTimer.test.tsx` — 14 tests
- Any other test files

---

- [ ] **Step 4: Verify the production build compiles**

```bash
cd frontend && npm run build
```

Expected: build completes with no type or compilation errors.
