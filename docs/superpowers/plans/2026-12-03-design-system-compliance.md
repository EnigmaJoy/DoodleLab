# Design System Compliance Fixes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all UI violations against the Agenda ADHD design system guidelines, working from critical to important.

**Architecture:** Pure CSS edits across 4 files. No data, auth, or component logic is touched. Order follows impact: chrome first (AppHeader, Modal, Settings), then page content (Calendar, Today).

**Tech Stack:** Next.js CSS Modules + global CSS. No CSS libraries. Tokens live in `globals.css :root` and `[data-palette]` selectors.

**NEVER commit** unless Grace explicitly says to.

---

## Files modified

| File | Scope |
|------|-------|
| `frontend/design-system/AppHeader.module.css` | Task 1 |
| `frontend/design-system/Modal.module.css` | Task 2 |
| `frontend/components/Settings.module.css` | Task 3 |
| `frontend/app/globals.css` | Tasks 4, 5, 6 |

---

## Task 1 — AppHeader: remove borders, fix easing, mobile height, reduced-motion

**Files:**
- Modify: `frontend/design-system/AppHeader.module.css`

**What to fix:**
- Lines 24, 37: `border-bottom` on `.root` and `.root[data-scrolled]` → no border, only box-shadow
- Lines 27–29: easing `cubic-bezier(0.4,0,0.2,1)` → `cubic-bezier(0.22,1,0.36,1)` (spec easing)
- Line 47: `height: auto` on mobile → `height: 64px`
- Lines 106–108: `.returnBtn` has `box-shadow: inset 0 0 0 1px ...` (creates border effect) → replace with spec glass inset glow
- Lines 183–186: `.secondaryBtn` same inset 1px border → replace
- Missing: `@media (prefers-reduced-motion: reduce)` block

- [ ] **Step 1: Edit `.root`**

Replace the full `.root` block (lines 5–30):

```css
.root {
  position:    sticky;
  top:         env(safe-area-inset-top, 0px);
  z-index:     10;
  display:     grid;
  grid-template-columns: auto 1fr auto auto;
  align-items: center;
  gap:         12px;
  min-height:  76px;
  height:      76px;
  padding:     0 24px;
  color:       #ffffff;

  background:              rgba(255, 255, 255, 0.07);
  backdrop-filter:         blur(20px) saturate(150%);
  -webkit-backdrop-filter: blur(20px) saturate(150%);
  box-shadow:              inset 0 0 16px rgba(255, 255, 255, 0.08);

  transition:
    background 200ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1);
}
```

- [ ] **Step 2: Edit `.root[data-scrolled]`**

Replace (lines 33–41):

```css
.root[data-scrolled] {
  background:              rgba(255, 255, 255, 0.13);
  backdrop-filter:         blur(32px) saturate(180%);
  -webkit-backdrop-filter: blur(32px) saturate(180%);
  box-shadow:
    0 2px 20px rgba(0, 0, 0, 0.18),
    inset 0 0 16px rgba(255, 255, 255, 0.10);
}
```

- [ ] **Step 3: Edit mobile breakpoint**

Replace (lines 43–51):

```css
@media (max-width: 499px) {
  .root {
    grid-template-columns: auto 1fr auto;
    min-height:  64px;
    height:      64px;
    padding:     8px 16px;
    gap:         4px 8px;
  }
}
```

- [ ] **Step 4: Fix `.returnBtn` inset border → glass glow**

Replace the box-shadow line in `.returnBtn` (line 106):

```css
/* was: box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.16); */
box-shadow: inset 0 0 12px rgba(255, 255, 255, 0.10);
```

- [ ] **Step 5: Fix `.secondaryBtn` inset border → glass glow**

Replace the box-shadow line in `.secondaryBtn` (line 184):

```css
/* was: box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14); */
box-shadow: inset 0 0 12px rgba(255, 255, 255, 0.08);
```

- [ ] **Step 6: Add reduced-motion block at end of file**

```css
@media (prefers-reduced-motion: reduce) {
  .root { transition: none; }
}
```

- [ ] **Step 7: Verify visually**

Run `cd frontend && pnpm dev` and open the app. The header must show NO visible line/border at the bottom. On scroll, depth comes from the box-shadow only, not a border. Mobile header must be exactly 64px.

---

## Task 2 — Modal: scrim, meta opacity, switch size, timePickerPanel border

**Files:**
- Modify: `frontend/design-system/Modal.module.css`

**What to fix:**
- Line 11: scrim background opacity `0.55` → `0.45`
- Line 21: scrim blur `blur(24px)` → `blur(14px)`
- Lines 33–37: `::backdrop` same as above
- Line 134: `.meta` color opacity `0.82` → `0.88`
- Line 160: `.description` color opacity `0.82` → `0.88`
- Line 258–259: `.fieldLabel` color opacity `0.82` → `0.88`
- Lines 285–317: `.switchBtn` / `.switchThumb` size 44×24 → 54×32, thumb color `#333333` → ink token
- Lines 466: `.timePickerPanel` → remove `border`

- [ ] **Step 1: Fix scrim color and blur in `.dialog`**

Edit line 11 and 21:
```css
/* line 11 — was: background: rgba(10, 10, 40, 0.55); */
background: rgba(10, 10, 40, 0.45);

/* line 21 — was: backdrop-filter: blur(24px); */
backdrop-filter:          blur(14px);
-webkit-backdrop-filter:  blur(14px);
```

- [ ] **Step 2: Fix `.dialog::backdrop`**

Replace (lines 32–37):
```css
.dialog::backdrop {
  background:               rgba(10, 10, 40, 0.45);
  backdrop-filter:          blur(14px);
  -webkit-backdrop-filter:  blur(14px);
  animation: scrimIn 200ms ease both;
}
```

- [ ] **Step 3: Fix text opacity for `.meta`, `.description`, `.fieldLabel`**

```css
/* .meta — was: rgba(255, 255, 255, 0.82) */
.meta { color: rgba(255, 255, 255, 0.88); }

/* .description — was: rgba(255, 255, 255, 0.82) */
.description { color: rgba(255, 255, 255, 0.88); }

/* .fieldLabel — was: rgba(255, 255, 255, 0.82) */
.fieldLabel { color: rgba(255, 255, 255, 0.88); }
```

- [ ] **Step 4: Fix switch size in Modal (`.switchBtn` / `.switchThumb`)**

Replace the full `.switchBtn` block (lines 285–316):

```css
.switchBtn {
  width:         54px;
  height:        32px;
  border-radius: 16px;
  border:        none;
  cursor:        pointer;
  padding:       3px;
  position:      relative;
  flex-shrink:   0;
  background:    rgba(255, 255, 255, 0.22);
  transition:    background 300ms ease;
}

.switchBtn[aria-checked="true"]  { background: rgba(255, 255, 255, 0.70); }
.switchBtn:focus-visible          { outline: 2px solid #ffffff; outline-offset: 2px; }

.switchThumb {
  display:        block;
  width:          26px;
  height:         26px;
  border-radius:  50%;
  background:     #ffffff;
  position:       absolute;
  top:            3px;
  left:           3px;
  transition:     transform 300ms ease;
  pointer-events: none;
}

.switchBtn[aria-checked="true"] .switchThumb {
  transform:  translateX(22px);
  background: var(--gradient-start, #1E3A8A);
}
```

- [ ] **Step 5: Remove border from `.timePickerPanel`**

```css
/* was: border: 1px solid rgba(255, 255, 255, 0.12); */
/* remove the border property entirely */
.timePickerPanel {
  display:        flex;
  flex-direction: column;
  gap:            12px;
  padding:        16px;
  border-radius:  16px;
  background:     rgba(255, 255, 255, 0.08);
}
```

- [ ] **Step 6: Verify**

Open a modal with a switch. Switch must be 54×32px. No visible line at bottom of scrim. Text is readable at 88% opacity.

---

## Task 3 — Settings: card border, divider, switch size

**Files:**
- Modify: `frontend/components/Settings.module.css`

**What to fix:**
- Line 97: `.card` has `border: 1px solid rgba(255,255,255,0.16)` → remove
- Lines 267–271: `.accountDivider` has `border-top: 1px solid ...` → replace with height-only spacer
- Lines 180–223: `.toggle` / `.toggleThumb` size 44×24 → 54×32, thumb `#333333` → ink token

- [ ] **Step 1: Remove border from `.card`**

Edit `.card` (around line 97): remove the `border` line entirely.

Before:
```css
backdrop-filter:          blur(28px) saturate(160%);
-webkit-backdrop-filter:  blur(28px) saturate(160%);
border:                   1px solid rgba(255, 255, 255, 0.16);
box-shadow:
```

After:
```css
backdrop-filter:          blur(28px) saturate(160%);
-webkit-backdrop-filter:  blur(28px) saturate(160%);
box-shadow:
```

- [ ] **Step 2: Replace `.accountDivider` with spacer**

Replace (lines 267–271):
```css
.accountDivider {
  display: block;
  height:  16px;
  border:  none;
  margin:  0;
}
```

- [ ] **Step 3: Fix switch size in Settings (`.toggle` / `.toggleThumb`)**

Replace the full `.toggle` block (lines 180–223):

```css
.toggle {
  width:         54px;
  height:        32px;
  border-radius: 16px;
  border:        none;
  cursor:        pointer;
  padding:       3px;
  position:      relative;
  flex-shrink:   0;
  background:    rgba(255, 255, 255, 0.22);
  transition:    background 300ms ease;
}

.toggle[aria-checked="true"] {
  background: rgba(255, 255, 255, 0.70);
}

.toggle:disabled {
  opacity: 0.45;
  cursor:  not-allowed;
}

.toggle:focus-visible {
  outline:        2px solid #ffffff;
  outline-offset: 2px;
}

.toggleThumb {
  display:          block;
  width:            26px;
  height:           26px;
  border-radius:    50%;
  background:       #ffffff;
  position:         absolute;
  top:              3px;
  left:             3px;
  transition:       transform 300ms ease;
  pointer-events:   none;
}

.toggle[aria-checked="true"] .toggleThumb {
  transform:  translateX(22px);
  background: var(--gradient-start, #1E3A8A);
}
```

- [ ] **Step 4: Verify**

Open Settings. No border visible around card. Switch is 54×32px. Divider line is gone — only spacing remains.

---

## Task 4 — Calendar (globals.css): borders, hardcoded colors

**Files:**
- Modify: `frontend/app/globals.css` (calendar section, approx lines 447–900)

**What to fix:**
- Line 454: `.cal-header` `border-bottom` → remove
- Line 470: `.cal-back-btn` `border` → remove
- Line 509: `.cal-nav-btn` `border` → remove
- Line 531: `.cal-today-btn` `border` → remove
- Line 607: `.cal-cell` `border: 1.5px solid ...` → remove
- Lines 632–634: `.cal-cell--today` uses `border-color`/`border-width` → replace with box-shadow highlight
- Line 699: `.cal-more` `border` → remove
- Lines 673–687: item chip colors hardcoded → palette tokens
- Lines 886, 897: `.cal-group-chip` hardcoded `#1a1a2e` and `#2a52e0` → palette tokens

- [ ] **Step 1: Remove border from `.cal-header`**

```css
/* was: border-bottom: 1px solid rgba(255, 255, 255, 0.15); */
/* remove the border-bottom property */
```

- [ ] **Step 2: Remove borders from `.cal-back-btn`, `.cal-nav-btn`, `.cal-today-btn`**

For each of the three: remove the `border: 1px solid ...` line. Keep all other properties.

- [ ] **Step 3: Remove border from `.cal-cell`, fix `.cal-cell--today`**

`.cal-cell`:
```css
/* was: border: 1.5px solid rgba(255, 255, 255, 0.15); */
/* remove border entirely */
/* add instead: */
box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.10);
```

`.cal-cell--today`:
```css
/* was: border-color: rgba(255, 255, 255, 0.85); border-width: 2px; */
/* replace with: */
.cal-cell--today {
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.80), 0 0 10px rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.14);
}
```

Also remove `transition: background 120ms ease, border-color 120ms ease;` from `.cal-cell` → `transition: background 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1);`

- [ ] **Step 4: Remove border from `.cal-more`**

```css
/* was: border: 1px solid rgba(255, 255, 255, 0.35); */
/* remove; keep background */
```

- [ ] **Step 5: Fix chip colors to use palette tokens**

Replace the three chip color blocks:

```css
.cal-item-chip--event {
  background: color-mix(in srgb, var(--glow-1, #818CF8) 22%, rgba(255,255,255,0.88));
  color:      #1a1a2e;
}

@supports not (color-mix(in srgb, red 50%, transparent)) {
  .cal-item-chip--event { background: rgba(200, 220, 255, 0.88); color: #0a2040; }
}

.cal-item-chip--note {
  background: #FEF3C7;
  color:      #4A3010;
  font-style: italic;
}

.cal-item-chip--reminder {
  background: #FCE7F3;
  color:      #9D174D;
}
```

- [ ] **Step 6: Fix `.cal-group-chip` hardcoded colors and focus**

```css
.cal-group-chip {
  display:     inline-flex;
  align-items: center;
  gap:         0.5rem;
  background:  color-mix(in srgb, var(--gradient-start, #1E3A8A) 85%, transparent);
  color:       #fff;
  border-radius: 999px;
  padding:     4px 14px 4px 4px;
  cursor:      pointer;
  border:      none;
  font-size:   0.875rem;
  font-weight: 500;
}

@supports not (color-mix(in srgb, red 50%, transparent)) {
  .cal-group-chip { background: rgba(30, 58, 138, 0.85); }
}

.cal-group-chip:focus-visible {
  outline:        2px solid var(--focus-ring, #ffffff);
  outline-offset: 3px;
}
```

- [ ] **Step 7: Verify**

Open the Calendar page. Cells must NOT have visible borders — only the subtle box-shadow glow. Today's cell is highlighted with an inner glow/ring, not a border. Chips use correct palette-aware or fixed-exception colors.

---

## Task 5 — Today (globals.css): entries, today-card, paper tokens

**Files:**
- Modify: `frontend/app/globals.css` (today section, approx lines 1059–1860+)

**What to fix:**
- Lines 1067–1069: `--paper` `#fffdf7` → `#FFFDF5`; `--paper-border` → keep token (used in focus rings) but update value to transparent; `--paper-shadow` → DS spec
- Line 1163: `.today-card` has `border: 1px solid var(--paper-border)` → remove border
- Line 1164: `.today-card` border-radius `16px` → `22px`
- Line 1235: `.today-btn` `border: 1px solid rgba(70,50,20,0.28)` → remove border
- Lines 1559, 1572: `border: 1px solid var(--paper-border)` on inner timeline elements → remove
- Line 1506: `.today-focus-input` `border: 1px dashed rgba(90,59,0,0.45)` → remove, use inset shadow
- Lines 1669–1670: `.today-entry--event`, `.today-entry--reminder` hardcoded colors + borders → DS spec
- Line 1711–1713: `.today-entry--block` dashed border + hardcoded colors → diagonal stripes

- [ ] **Step 1: Update paper tokens**

Find and replace the token block (around lines 1066–1079):

```css
:root {
  --paper:             #FFFDF5;
  --paper-sunk:        #F5F1E8;
  --paper-border:      rgba(70, 50, 20, 0.08);
  --paper-shadow:      0 14px 34px rgba(30, 10, 40, 0.18);
  --ink:               #2A2320;
  --ink-muted:         #635c51;
  --ink-accent:        #2a52e0;
  --focus-paper:       #fff1bf;
  --focus-paper-border:#e9c860;
  --focus-ink:         #5a3b00;
  --postit-paper:      #FDE68A;
  --font-hand-stack:   var(--font-hand), 'Comic Sans MS', cursive;
  --paper-focus-ring:  0 0 0 2px var(--paper), 0 0 0 4px var(--ink-accent);
}
```

(Update `--paper-border` to near-transparent `0.08`; remove it only from explicit borders in next steps. Keep the token for focus ring compositions where it is used as a gap, not a border.)

- [ ] **Step 2: Fix `.today-card` — remove border, fix radius**

```css
.today-card {
  background:    var(--paper);
  color:         var(--ink);
  /* border removed */
  border-radius: 22px;
  box-shadow:    var(--paper-shadow);
  padding:       1rem 1.25rem;
}
```

- [ ] **Step 3: Remove border from `.today-btn`**

Find `.today-btn` (line ~1232). Remove `border: 1px solid rgba(70, 50, 20, 0.28);`. Keep all other properties.

- [ ] **Step 4: Remove borders from inner timeline elements**

Find and remove `border: 1px solid var(--paper-border)` from lines ~1559 and ~1860. Find and remove `border-top: 1px solid var(--paper-border)` from line ~1572. These are inner separators; use gap/padding for spacing instead.

- [ ] **Step 5: Fix `.today-focus-input` — remove dashed border, add focus shadow**

```css
.today-focus-input {
  width:         100%;
  resize:        vertical;
  padding:       0.5rem 0.75rem;
  border-radius: 12px;
  border:        none;
  background:    rgba(255, 255, 255, 0.55);
  font-family:   var(--font-hand-stack);
  font-size:     1.75rem;
  line-height:   1.2;
  color:         #2c2210;
  box-shadow:    inset 0 0 0 1.5px rgba(90, 59, 0, 0.18);
}

.today-focus-input:focus {
  outline:    none;
  box-shadow: inset 0 0 0 2px rgba(90, 59, 0, 0.45);
}
```

- [ ] **Step 6: Fix `.today-entry--event` and `.today-entry--reminder`**

```css
/* DS: appointment = ink at 10% */
.today-entry--event {
  background: rgba(42, 35, 32, 0.08);
  color:      var(--ink, #2A2320);
  /* border removed */
}

/* DS fixed exception: reminder #FCE7F3 / #9D174D */
.today-entry--reminder {
  background:    #FCE7F3;
  color:         #9D174D;
  border-radius: 999px;
  /* border removed */
}
```

- [ ] **Step 7: Fix `.today-entry--block` — diagonal stripes, no dashed border**

```css
/* DS: flexible block = diagonal stripes in the "to" color */
.today-entry--block {
  background:
    repeating-linear-gradient(
      -45deg,
      color-mix(in srgb, var(--gradient-end, #6D28D9) 16%, transparent) 0px,
      color-mix(in srgb, var(--gradient-end, #6D28D9) 16%, transparent) 3px,
      transparent 3px,
      transparent 10px
    );
  color:      var(--ink, #2A2320);
  border:     none;
  transition: box-shadow 150ms cubic-bezier(0.22, 1, 0.36, 1);
}

@supports not (color-mix(in srgb, red 50%, transparent)) {
  .today-entry--block {
    background: rgba(109, 40, 217, 0.10);
  }
}

.today-entry--block[data-active] {
  z-index:    4;
  box-shadow: 0 10px 24px color-mix(in srgb, var(--gradient-end, #6D28D9) 28%, transparent);
}

/* Invalid: neutral + calm, no red, no dashed border */
.today-entry--block[data-invalid] {
  background: rgba(42, 35, 32, 0.06);
  color:      var(--ink-muted, #635c51);
}
```

- [ ] **Step 8: Verify**

Open Today page. Cards have no visible border. Border-radius on cards is visibly rounder (22px vs 16px). Today entries: events = soft ink tint, reminders = pink with dark pink text, blocks = diagonal stripe pattern using the active palette's "to" color.

---

## Task 6 — Typography and layout (globals.css)

**Files:**
- Modify: `frontend/app/globals.css` (today section)

**What to fix:**
- Line ~1195: `font-weight: 707` → `font-weight: 700`
- Lines ~1186, ~1196: `letter-spacing: 0.08em` on section labels → `0.16em`
- Line ~1179: `.today-card-title` `font-size: 1.0625rem` (17px) → `1.125rem` (18px)
- Line ~1139: `.today-main` `padding: 1.25rem 1rem 2.5rem` → `12px 24px 40px` mobile / `12px 24px 40px` desktop

- [ ] **Step 1: Fix font-weight 707**

Find `.today-section-label` and change `font-weight: 707` → `font-weight: 700`.

- [ ] **Step 2: Fix section label letter-spacing**

Find `.today-group-label` and `.today-section-label`. Change `letter-spacing: 0.08em` → `letter-spacing: 0.16em` on both.

- [ ] **Step 3: Fix card title font size**

Find `.today-card-title`. Change `font-size: 1.0625rem` → `font-size: 1.125rem`.

- [ ] **Step 4: Fix today-main padding**

Replace `.today-main` padding:
```css
.today-main {
  display:               grid;
  grid-template-columns: minmax(0, 1fr);
  gap:                   1.25rem;
  padding:               12px 24px 40px;
  max-width:             1280px;
  margin:                0 auto;
}

@media (min-width: 960px) {
  .today-main {
    grid-template-columns: minmax(0, 1.45fr) minmax(330px, 1fr);
    align-items:           start;
    padding:               12px 24px 40px;
  }
}
```

- [ ] **Step 5: Verify**

Check the Today page. Section labels are uppercase with wider tracking. Card titles are 18px. No overly compressed typography. Padding matches the grid.

---

## Self-Review

After all tasks are complete:

1. `border:` search in the 4 modified files — confirm zero instances remain except `border: none` and focus-related uses.
2. `#333333` search — must not appear.
3. `0.55` search in Modal — must not appear in scrim opacity.
4. `0.82` search in Modal — must not appear except in `actionNote` secondary-tier text.
5. `font-weight: 707` — must not appear anywhere.
6. `letter-spacing: 0.08em` on section labels — must not appear.
7. `border-radius: 16px` on `.today-card` — must be 22px.
