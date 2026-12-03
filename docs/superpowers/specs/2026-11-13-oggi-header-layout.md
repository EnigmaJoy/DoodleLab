# Oggi Header Layout Fix

**Date:** 2026-11-13  
**Status:** Approved by Grace

---

## Root Cause

`AppHeader.module.css` applies a **fixed height** (`76px` desktop / `64px` mobile) to the header. On the Oggi page, `TodayView` passes three text items stacked inside `titleBlock`:

1. `.meta` — "venerdì 13 novembre" — `0.9375rem`, no explicit `line-height` → ~18–23px at browser default 1.5
2. `.title` — "Oggi" — `1.5rem × 1.2` → ~29px
3. `.subtitle` — "Una cosa alla volta" — `0.8125rem`, no explicit `line-height` → ~16–20px

**Total at default line-height:** ~72px. On mobile (`height: 64px`) the content overflows by ~8px. With `align-items: center` on the grid, the overflow bleeds both directions and the date visually overlaps the "Oggi" title.

The fix: move the date out of `titleBlock` entirely and place it in a dedicated right-side slot. `titleBlock` then contains only h1 + subtitle (~49px), which fits comfortably at any viewport width or zoom level.

---

## Scope

**Files to change:**
- `frontend/design-system/AppHeader.tsx`
- `frontend/design-system/AppHeader.module.css`
- `frontend/components/today/TodayView.tsx`

**Not changed:**
- CalendarView, NoteBoard, Settings — no `trailingMeta` prop → no effect
- `--app-header-h: 76px` CSS variable in globals.css
- Sticky behavior, glass effect, scroll detection, button semantics
- Any backend, auth, Calendar, task, or data-persistence code
- No git commits/pushes without explicit authorization

---

## AppHeader.tsx changes

### New prop

```ts
export interface AppHeaderProps {
  // ... existing props ...
  trailingMeta?: string   // NEW: text shown right of title, left of actions
}
```

### New JSX element

Insert between the `viewControl` block and the `actions` block:

```tsx
{trailingMeta && (
  <span className={styles.trailingMeta} aria-label={trailingMeta}>
    {trailingMeta}
  </span>
)}
```

The `aria-label` matches the content (the date string is already human-readable). No additional ARIA role needed — it is decorative contextual text, not an interactive element.

### Grid auto-placement behavior

The header grid is `auto 1fr auto auto` (4 columns). On the Oggi page:
- `viewControl` is `undefined` → that div is not rendered
- `trailingMeta` is the 3rd rendered child → auto-places into grid column 3
- `actions` (Calendar) is the 4th rendered child → auto-places into grid column 4

Result on desktop: `[Menu] [Oggi + subtitle] [date] [Calendar]`

On pages with `viewControl` (Calendar page): `trailingMeta` is `undefined` → not rendered → grid auto-placement is unchanged.

---

## AppHeader.module.css changes

### 1. Fixed height → min-height

```css
/* Before */
.root {
  height: 76px;
  /* ... */
}

/* After */
.root {
  min-height: 76px;
  height: auto;
  /* ... */
}
```

Same change in the `@media (max-width: 499px)` block: `height: 64px` → `min-height: 64px; height: auto`.

This allows the header to expand when the mobile second row is active, without changing its appearance when only one row is needed.

### 2. New `.trailingMeta` rule (desktop default)

```css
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
```

Matches the visual weight of the existing `.meta` class. Right-aligned so it reads from the Calendar icon side.

### 3. Mobile second-row layout (`≤ 499px`)

```css
@media (max-width: 499px) {
  .root {
    grid-template-columns: auto 1fr auto;  /* 3 cols: returnBtn | titleBlock | actions */
    min-height: 64px;
    height:     auto;
    padding:    8px 16px;
    gap:        4px 8px;
  }

  .trailingMeta {
    grid-row:       2;
    grid-column:    1 / -1;
    text-align:     left;
    font-size:      0.8125rem;
    padding-bottom: 4px;
  }
}
```

**How the auto-placement works on mobile:**

Grid has 3 columns. Items placed in DOM order:
- `returnBtn` → row 1, col 1
- `titleBlock` → row 1, col 2 (1fr)
- `trailingMeta` → explicitly row 2, col 1–3 (skipped by auto-placement for row 1)
- `actions` → row 1, col 3

Result:
- Row 1: `[Menu] [Oggi + Una cosa alla volta] [Calendar]`
- Row 2: `[venerdì 13 novembre]` (full width, left-aligned)

The date string is never truncated or hidden. The header grows to contain both rows. No horizontal overflow.

---

## TodayView.tsx change

```tsx
// Before
<AppHeader
  returnVariant="menu"
  onMenuOpen={() => router.replace('/?view=menu')}
  meta={displayedDay ? formatDayHeading(displayedDay) : undefined}
  title="Oggi"
  subtitle="Una cosa alla volta"
  actions={[{ kind: 'icon', label: 'Calendario', icon: <CalendarIcon size={20} />, onClick: () => router.push('/calendar') }]}
/>

// After
<AppHeader
  returnVariant="menu"
  onMenuOpen={() => router.replace('/?view=menu')}
  trailingMeta={displayedDay ? formatDayHeading(displayedDay) : undefined}
  title="Oggi"
  subtitle="Una cosa alla volta"
  actions={[{ kind: 'icon', label: 'Calendario', icon: <CalendarIcon size={20} />, onClick: () => router.push('/calendar') }]}
/>
```

One prop renamed. No logic change.

---

## Responsive behavior summary

| Viewport | Row 1 | Row 2 |
|---|---|---|
| > 499px (desktop/tablet) | Menu · Oggi + subtitle · date · Calendar | — |
| ≤ 499px (mobile) | Menu · Oggi + subtitle · Calendar | date (full width) |

Minimum 44×44px touch targets preserved on all buttons.  
iOS safe-area inset: handled by existing `top: env(safe-area-inset-top, 0px)` — unchanged.  
Sticky behavior: unchanged (`position: sticky`).

---

## Accessibility

- `trailingMeta` renders as a `<span>` with `aria-label` matching the visible text — readable by screen readers as contextual information.
- `h1` ("Oggi") remains the page heading with correct semantics.
- Focus order: Menu → (no extra tab stop for the date span) → Calendar. The date is non-interactive.
- Browser zoom: `min-height: auto` lets the header grow if font scaling increases text height.

---

## Verification checklist

1. Desktop (≥ 1024px): date appears right of title, left of Calendar; no overlap.
2. Tablet (~768px): same single-row layout; spacing reduces naturally.
3. Mobile 390px, 375px: date on second row; Oggi title fully visible; no overflow.
4. Mobile 320px: same two-row layout; no truncation; no horizontal scroll.
5. Very long date string: ellipsis on desktop if necessary; wraps to full row on mobile.
6. No `meta` stacking issue — titleBlock shows only h1 + subtitle.
7. `--app-header-h` variable (76px) still correct for pages without a second row.
8. Calendar page unaffected.
9. `npx tsc --noEmit` passes.
10. `npx vitest run` passes (AppHeader tests).
11. `npm run build` passes.
