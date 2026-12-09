# Radial Menu v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the radial navigation menu so every satellite item shows a visible label under its icon, with a new cleaner icon set, a calm 4-phase tap animation, and satellite buttons that also carry labels.

**Architecture:** Items become `<button>` elements (no longer `<Link>`) managed by a tap-phase state machine in `RadialMenu.tsx`; navigation fires via `router.push()` after the fly animation completes. A new `RadialMenuIcons.tsx` file owns all icon SVGs. CSS animation is entirely data-attribute-driven — no JS animation library.

**Tech Stack:** Next.js App Router (`useRouter`, `usePathname`), React `forwardRef`, CSS Modules, CSS custom properties, `prefers-reduced-motion`

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Modify | `frontend/lib/constants.ts` | Add tap-animation timing constants; update ring radius and open stagger |
| Create | `frontend/components/RadialMenuIcons.tsx` | All 8 stroke icons + `MenuSectionIcon` mapper |
| Modify | `frontend/components/RadialMenu.module.css` | Label-below-bubble items, adaptive radius, 2-bar hamburger, tap phases, labelled satellites |
| Modify | `frontend/components/RadialMenuItem.tsx` | `<button>` instead of `<Link>`, label slot, `tapPhase` + `isOther` props |
| Modify | `frontend/components/RadialMenu.tsx` | Tap state machine, `router.push()`, `usePathname()` active detection, updated ref types |
| Modify | `frontend/components/AppShell.tsx` | Update `firstItemRef` type to `HTMLButtonElement` |
| Modify | `frontend/components/RadialMenu.test.tsx` | Mock `next/navigation`, update aria-labels, add tap test |

---

## Task 1 — Update `lib/constants.ts`

**Files:**
- Modify: `frontend/lib/constants.ts`

- [ ] **Step 1: Update the constants**

Replace the entire file with:

```ts
// lib/constants.ts
import { SECTIONS } from './sections'
import type { SectionId } from './sections'

export const APP_NAME = 'agenda'

/** BCP-47 locale tag used for all date/time formatting in the app. */
export const LOCALE = 'it-IT'

/** Ring radius in px: distance from center to each radial item midpoint. */
export const RING_RADIUS_PX = 250

/** Per-item stagger delay in ms on open (item 0 opens first). */
export const OPEN_STAGGER_MS = 45

/** Per-item stagger delay in ms on close (item N-1 closes first). */
export const CLOSE_STAGGER_MS = 25

// ── Tap animation timing ──────────────────────────────────────────────────

/** Stagger for retract phase (all items pull back slightly), ms per item. */
export const TAP_RETRACT_STAGGER_MS = 25

/** How long after tap before the selected item starts flying, ms. */
export const TAP_FLY_DELAY_MS = 140

/** When router.push() fires after tap start, ms. */
export const TAP_NAVIGATE_DELAY_MS = 620

/** Total tap animation duration before state resets, ms. */
export const TAP_TOTAL_MS = 1400

// Angles are measured clockwise from 12 o'clock (top).
const MENU_ITEM_ANGLES: Array<{ id: SectionId; angle: number }> = [
  { id: 'today',     angle:   0 },   // 12h
  { id: 'calendar',  angle:  60 },   // 2h
  { id: 'board',     angle: 120 },   // 4h
  { id: 'inbox',     angle: 180 },   // 6h
  { id: 'notebook',  angle: 240 },   // 8h
  { id: 'exercises', angle: 300 },   // 10h
]

interface MenuItem {
  id:    SectionId
  label: string
  angle: number   // degrees, clockwise from top (0 = 12h)
}

export const MENU_ITEMS: readonly MenuItem[] = MENU_ITEM_ANGLES.map(({ id, angle }) => {
  const section = SECTIONS.find(s => s.id === id)!
  return { id, label: section.label, angle }
})
```

- [ ] **Step 2: Verify no TypeScript errors**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors (or only pre-existing ones unrelated to constants.ts).

- [ ] **Step 3: Commit**

```bash
git add frontend/lib/constants.ts
git commit -m "feat(radial-menu): add tap-animation timing constants, update ring radius to 250"
```

---

## Task 2 — Create `components/RadialMenuIcons.tsx`

**Files:**
- Create: `frontend/components/RadialMenuIcons.tsx`

This file owns all stroke icons for the radial menu (both radial satellites and fallback list). All icons share `strokeWidth={1.5}`, single SVG `<path>`, `viewBox="0 0 24 24"`.

- [ ] **Step 1: Create the file**

```tsx
// components/RadialMenuIcons.tsx

const common = {
  width:            24,
  height:           24,
  viewBox:          '0 0 24 24',
  fill:             'none',
  stroke:           'currentColor',
  strokeWidth:      1.5,
  strokeLinecap:    'round'  as const,
  strokeLinejoin:   'round'  as const,
  'aria-hidden':    true     as const,
}

export function OggiIcon() {
  return (
    <svg {...common}>
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M19.07 4.93l-1.41 1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />
    </svg>
  )
}

export function CalendarioIcon() {
  return (
    <svg {...common}>
      <path d="M8 2v3m8-3v3M3 8h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm4 11h2m2 0h2" />
    </svg>
  )
}

export function LavagnaIcon() {
  return (
    <svg {...common}>
      <path d="M2 3h20v13H2V3zm10 13v5m-4 0h8M7 8h10M7 11h6" />
    </svg>
  )
}

export function InboxIcon() {
  return (
    <svg {...common}>
      <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 9h5l2 3h2l2-3h5" />
    </svg>
  )
}

export function QuadernoIcon() {
  return (
    <svg {...common}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
}

export function EserciziIcon() {
  return (
    <svg {...common}>
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  )
}

export function ImpostazioniIcon() {
  return (
    <svg {...common}>
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.07-2.07.93-.93-1.5-2.6-1.3.5a5.5 5.5 0 0 0-1.1-.64L15.86 8h-3l-.24 1.26a5.5 5.5 0 0 0-1.1.64l-1.3-.5-1.5 2.6.93.93a5.5 5.5 0 0 0 0 1.14l-.93.93 1.5 2.6 1.3-.5c.34.24.71.46 1.1.64L12.14 19h3l.24-1.26c.39-.18.76-.4 1.1-.64l1.3.5 1.5-2.6-.93-.93a5.5 5.5 0 0 0 0-1.14z" />
    </svg>
  )
}

export function EsciIcon() {
  return (
    <svg {...common}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />
    </svg>
  )
}

/** Maps a section id or satellite id to its icon component. */
export function MenuSectionIcon({ id, size = 24 }: { id: string; size?: number }) {
  const props = { ...common, width: size, height: size }
  switch (id) {
    case 'today':     return <svg {...props}><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M19.07 4.93l-1.41 1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" /></svg>
    case 'calendar':  return <svg {...props}><path d="M8 2v3m8-3v3M3 8h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm4 11h2m2 0h2" /></svg>
    case 'board':     return <svg {...props}><path d="M2 3h20v13H2V3zm10 13v5m-4 0h8M7 8h10M7 11h6" /></svg>
    case 'inbox':     return <svg {...props}><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 9h5l2 3h2l2-3h5" /></svg>
    case 'notebook':  return <svg {...props}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
    case 'exercises': return <svg {...props}><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
    case 'settings':  return <svg {...props}><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.07-2.07.93-.93-1.5-2.6-1.3.5a5.5 5.5 0 0 0-1.1-.64L15.86 8h-3l-.24 1.26a5.5 5.5 0 0 0-1.1.64l-1.3-.5-1.5 2.6.93.93a5.5 5.5 0 0 0 0 1.14l-.93.93 1.5 2.6 1.3-.5c.34.24.71.46 1.1.64L12.14 19h3l.24-1.26c.39-.18.76-.4 1.1-.64l1.3.5 1.5-2.6-.93-.93a5.5 5.5 0 0 0 0-1.14z" /></svg>
    case 'exit':      return <svg {...props}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" /></svg>
    default:          return <svg {...props}><path d="M12 7a5 5 0 1 0 0 10A5 5 0 0 0 12 7z" /></svg>
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -20
```

Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/components/RadialMenuIcons.tsx
git commit -m "feat(radial-menu): add RadialMenuIcons with 8 stroke icons and MenuSectionIcon mapper"
```

---

## Task 3 — Rewrite `components/RadialMenu.module.css`

**Files:**
- Modify: `frontend/components/RadialMenu.module.css`

Key changes:
- Items: 140px × 140px container, 104px glass bubble, label text below
- Adaptive `--ring-radius` CSS var (default 250px, capped to viewport)
- Tap phase classes: `data-tap-phase` on the tapped item, `data-tap-other` on others
- 2-bar hamburger (remove `.barMid`)
- Satellites carry a label text
- Center button shrinks to 80px

- [ ] **Step 1: Replace the file**

```css
/* components/RadialMenu.module.css */

/* TODO: glass surface styles (glow, radial-gradient, backdrop-filter, mask)
   are candidates for a shared CSS module used by sign-in, unlock, and radial menu. */

/* ── Keyframes ─────────────────────────────────────────────── */

@keyframes drift-1 {
  from { transform: translate(0, 0); }
  to   { transform: translate(28px, -22px); }
}

@keyframes drift-2 {
  from { transform: translate(0, 0); }
  to   { transform: translate(-24px, 30px); }
}

@keyframes drift-3 {
  from { transform: translate(0, 0); }
  to   { transform: translate(20px, 18px); }
}

@keyframes centerPulse {
  0%   { transform: scale(1);    opacity: 1; }
  40%  { transform: scale(1.18); opacity: 0.85; }
  100% { transform: scale(1);    opacity: 1; }
}

/* ── Reduced motion ────────────────────────────────────────── */

@media (prefers-reduced-motion: reduce) {
  .glow {
    animation: none;
  }
  .item {
    transition: opacity 150ms linear !important;
    transition-delay: 0ms !important;
  }
  .itemBubble {
    transition: none !important;
  }
}

/* ── Root ──────────────────────────────────────────────────── */

.root {
  position:        fixed;
  inset:           0;
  z-index:         2;
  display:         flex;
  align-items:     center;
  justify-content: center;
  background: linear-gradient(135deg, var(--bg-from), var(--bg-to));
  color: #ffffff;
}

/* ── Decorative glows ──────────────────────────────────────── */

.glow {
  position:       absolute;
  border-radius:  50%;
  pointer-events: none;
  filter:         blur(14px);
}

.glow1 {
  width:      340px;
  height:     340px;
  top:        200px;
  left:       280px;
  background: var(--glow-1);
  opacity:    0.70;
  animation:  drift-1 12s ease-in-out infinite alternate;
}

.glow2 {
  width:      360px;
  height:     360px;
  top:        380px;
  left:       560px;
  background: var(--glow-2);
  opacity:    0.65;
  animation:  drift-2 14s ease-in-out infinite alternate;
}

.glow3 {
  width:      200px;
  height:     200px;
  top:        160px;
  left:       470px;
  background: var(--glow-3);
  opacity:    0.50;
  animation:  drift-3 16s ease-in-out infinite alternate;
}

/* ── Items container ───────────────────────────────────────── */

.items {
  position:        absolute;
  inset:           0;
  display:         flex;
  align-items:     center;
  justify-content: center;
}

/* ── Radial layout wrapper ─────────────────────────────────── */

/*
 * --ring-radius: adaptive distance from center to bubble midpoint.
 * min(250px, half-the-shorter-viewport-side minus center-button-half and padding).
 */
.radialLayout {
  --ring-radius: min(250px, calc(min(100vw, 100vh) / 2 - 90px));
}

/* ── Radial item ────────────────────────────────────────────── */

/*
 * Each item is a 140 × 140 px container centred on the ring origin.
 * It holds a 104 px glass bubble and a text label below.
 * Positioning: rotate(--angle) translateX(--ring-radius) rotate(-angle)
 * --angle = (clockwise-from-top degrees - 90), standard CSS convention.
 *
 * Closed: translateX(60px), opacity 0
 * Open:   translateX(--ring-radius), opacity 1
 */

.item {
  position:    absolute;
  top:         50%;
  left:        50%;
  width:       140px;
  height:      140px;
  margin-top:  -70px;
  margin-left: -70px;

  display:        flex;
  flex-direction: column;
  align-items:    center;
  gap:            8px;

  background:     none;
  border:         none;
  cursor:         pointer;
  color:          #ffffff;
  text-decoration: none;
  padding:        0;

  /* Closed (default) state */
  opacity: 0;
  transform: rotate(var(--angle)) translateX(60px) rotate(calc(-1 * var(--angle)));
  transition:
    transform 560ms cubic-bezier(0.34, 1.4, 0.64, 1),
    opacity   220ms ease;
  transition-delay: var(--stagger-close, 0ms);
}

/* Open state */
.item[data-open] {
  opacity: 1;
  transform: rotate(var(--angle)) translateX(var(--ring-radius)) rotate(calc(-1 * var(--angle)));
  transition-delay: var(--stagger, 0ms);
}

.item:focus-visible {
  outline: none;
}
.item:focus-visible .itemBubble {
  outline:        2px solid #ffffff;
  outline-offset: 2px;
}

/* ── Tap phase: pressing — tapped item highlights, others retract slightly */

.item[data-tap-phase="pressing"] {
  transform: rotate(var(--angle)) translateX(calc(var(--ring-radius) - 15px)) rotate(calc(-1 * var(--angle)));
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: var(--tap-stagger, 0ms);
}

.item[data-tap-phase="pressing"] .itemBubble {
  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.40) 0%,
    rgba(255, 255, 255, 0.14) 60%,
    transparent 100%
  );
  transform: scale(0.92);
}

/* other items retract when any item is in fly/pressing state */
.item[data-tap-other] {
  transform: rotate(var(--angle)) translateX(calc(var(--ring-radius) - 15px)) rotate(calc(-1 * var(--angle)));
  transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: var(--tap-stagger, 0ms);
  opacity: 0.55;
}

/* ── Tap phase: flying — tapped item moves toward center */

.item[data-tap-phase="flying"] {
  opacity: 1;
  transform: rotate(var(--angle)) translateX(60px) rotate(calc(-1 * var(--angle))) scale(1.25);
  transition:
    transform 480ms cubic-bezier(0.34, 1.4, 0.64, 1),
    opacity   480ms ease;
  transition-delay: 0ms;
}

.item[data-tap-phase="flying"] .itemBubble {
  transform: scale(1.1);
}

/* ── Tap phase: arriving — item fades, center button pulses */

.item[data-tap-phase="arriving"] {
  opacity: 0;
  transition: opacity 200ms ease;
  transition-delay: 0ms;
}

/* ── Item glass bubble ─────────────────────────────────────── */

.itemBubble {
  width:           104px;
  height:          104px;
  border-radius:   50%;
  display:         flex;
  align-items:     center;
  justify-content: center;
  flex-shrink:     0;

  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.22) 0%,
    rgba(255, 255, 255, 0.06) 60%,
    transparent 100%
  );
  backdrop-filter:          blur(28px) saturate(160%);
  -webkit-backdrop-filter:  blur(28px) saturate(160%);
  mask-image:               radial-gradient(circle, black 40%, transparent 100%);
  -webkit-mask-image:       radial-gradient(circle, black 40%, transparent 100%);

  transition: transform 180ms ease, background 180ms ease;
}

@supports not (backdrop-filter: blur(1px)) {
  .itemBubble {
    background: rgba(255, 255, 255, 0.18);
  }
}

/* Active (current page) bubble */
.itemBubble[data-active] {
  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.38) 0%,
    rgba(255, 255, 255, 0.14) 60%,
    transparent 100%
  );
}

/* ── Item label (below bubble) ────────────────────────────── */

.itemLabel {
  font-size:      11px;
  font-weight:    700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color:          rgba(255, 255, 255, 0.90);
  text-shadow:    0 1px 4px rgba(0, 0, 0, 0.45);
  line-height:    1;
  user-select:    none;
  pointer-events: none;
}

/* ── Item icon wrapper ─────────────────────────────────────── */

.itemIcon {
  display:         flex;
  align-items:     center;
  justify-content: center;
  flex-shrink:     0;
}

/* ── Fallback grid (<= 499px) ──────────────────────────────── */

.fallback {
  display:               none;
  grid-template-columns: 1fr 1fr;
  gap:                   12px;
  padding:               0;
  margin:                0;
  list-style:            none;
}

.fallbackItem {}

.fallbackItem a {
  display:         flex;
  align-items:     center;
  gap:             10px;
  width:           160px;
  height:          52px;
  padding:         0 20px;
  border-radius:   26px;
  text-decoration: none;
  color:           #ffffff;
  font-size:       0.8125rem;
  font-weight:     500;

  background: radial-gradient(
    ellipse at left center,
    rgba(255, 255, 255, 0.22) 0%,
    rgba(255, 255, 255, 0.06) 70%,
    transparent 100%
  );
  backdrop-filter:          blur(28px) saturate(160%);
  -webkit-backdrop-filter:  blur(28px) saturate(160%);
  mask-image:               linear-gradient(to right, black 70%, transparent 100%);
  -webkit-mask-image:       linear-gradient(to right, black 70%, transparent 100%);
}

.fallbackItem a:focus-visible {
  outline:        2px solid #ffffff;
  outline-offset: 2px;
}

@supports not (backdrop-filter: blur(1px)) {
  .fallbackItem a {
    background: rgba(255, 255, 255, 0.18);
  }
}

@media (max-width: 499px) {
  .radialLayout {
    display: none;
  }
  .fallback {
    display: grid;
  }
}

/* ── Center button ─────────────────────────────────────────── */

.center {
  position:        relative;
  z-index:         1;
  width:           80px;
  height:          80px;
  border-radius:   50%;
  border:          none;
  cursor:          pointer;
  display:         flex;
  align-items:     center;
  justify-content: center;
  color:           #ffffff;

  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.28) 0%,
    rgba(255, 255, 255, 0.08) 70%,
    transparent 100%
  );
  backdrop-filter:          blur(28px) saturate(160%);
  -webkit-backdrop-filter:  blur(28px) saturate(160%);
  mask-image:               radial-gradient(circle, black 50%, transparent 100%);
  -webkit-mask-image:       radial-gradient(circle, black 50%, transparent 100%);
  transition:               transform 300ms ease;
}

.center:focus-visible {
  outline:        2px solid #ffffff;
  outline-offset: 2px;
}

.center[data-pulse] {
  animation: centerPulse 400ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@supports not (backdrop-filter: blur(1px)) {
  .center {
    background: rgba(255, 255, 255, 0.22);
  }
}

/* ── Hamburger bars (2-bar: top + bottom, animate to X) ──── */

/*
 * Two bars stacked vertically inside .bars, gap 6px, each bar 2px.
 * Distance from each bar's centre to the flex midpoint = (2/2 + 6/2) = 4px.
 * → translateY(±4px) rotate(±45deg) makes a perfect X.
 */

.bars {
  display:        flex;
  flex-direction: column;
  gap:            6px;
  align-items:    center;
}

.bar {
  display:          block;
  width:            20px;
  height:           2px;
  border-radius:    1px;
  background:       currentColor;
  transform-origin: center;
  flex-shrink:      0;
  transition: transform 280ms ease, opacity 280ms ease;
}

.center[aria-expanded="true"] .barTop {
  transform: translateY(4px) rotate(45deg);
}

.center[aria-expanded="true"] .barBottom {
  transform: translateY(-4px) rotate(-45deg);
}

/* ── Satellite row (bottom-right corner) ───────────────────── */

.satelliteRow {
  position:       absolute;
  bottom:         24px;
  right:          24px;
  display:        flex;
  flex-direction: column;
  align-items:    flex-end;
  gap:            8px;
  z-index:        1;
}

/*
 * Each satellite: icon bubble (40px) + label text to the left.
 * Layout: label — bubble, right-aligned.
 */
.satellite {
  display:         flex;
  align-items:     center;
  gap:             8px;
  background:      none;
  border:          none;
  cursor:          pointer;
  color:           #ffffff;
  text-decoration: none;
  padding:         0;
}

.satelliteBubble {
  display:         flex;
  align-items:     center;
  justify-content: center;
  width:           44px;
  height:          44px;
  border-radius:   50%;
  flex-shrink:     0;

  background: radial-gradient(
    circle,
    rgba(255, 255, 255, 0.20) 0%,
    rgba(255, 255, 255, 0.06) 60%,
    transparent 100%
  );
  backdrop-filter:          blur(20px) saturate(140%);
  -webkit-backdrop-filter:  blur(20px) saturate(140%);
  mask-image:               radial-gradient(circle, black 40%, transparent 100%);
  -webkit-mask-image:       radial-gradient(circle, black 40%, transparent 100%);
  transition:               opacity 200ms ease;
}

.satelliteLabel {
  font-size:      11px;
  font-weight:    700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color:          rgba(255, 255, 255, 0.80);
  text-shadow:    0 1px 4px rgba(0, 0, 0, 0.45);
  user-select:    none;
}

.satellite:focus-visible .satelliteBubble {
  outline:        2px solid #ffffff;
  outline-offset: 2px;
}

@supports not (backdrop-filter: blur(1px)) {
  .satelliteBubble {
    background: rgba(255, 255, 255, 0.18);
  }
}
```

- [ ] **Step 2: Verify no visual regressions (manual)**

Open the radial menu in a browser. Confirm: glows still render, center button is 80px, hamburger has 2 bars only. Items will appear empty until Task 4.

- [ ] **Step 3: Commit**

```bash
git add frontend/components/RadialMenu.module.css
git commit -m "feat(radial-menu): redesign CSS — label-below-bubble items, adaptive radius, 2-bar hamburger, tap phases, labelled satellites"
```

---

## Task 4 — Update `components/RadialMenuItem.tsx`

**Files:**
- Modify: `frontend/components/RadialMenuItem.tsx`

Change from `<Link>` to `<button>`, add label slot below the bubble, add `tapPhase` and `isOther` props, use `MenuSectionIcon` from the new icons file.

- [ ] **Step 1: Rewrite the file**

```tsx
// components/RadialMenuItem.tsx
import { forwardRef, type CSSProperties } from 'react'
import { OPEN_STAGGER_MS, CLOSE_STAGGER_MS, TAP_RETRACT_STAGGER_MS, MENU_ITEMS } from '@/lib/constants'
import { MenuSectionIcon } from './RadialMenuIcons'
import styles from './RadialMenu.module.css'

type MenuItem = (typeof MENU_ITEMS)[number]

export type TapPhase = 'idle' | 'pressing' | 'flying' | 'arriving'

interface RadialMenuItemProps {
  item:     MenuItem
  index:    number
  isOpen:   boolean
  isActive: boolean
  tapPhase: TapPhase   // 'idle' when this item is not the tapped one
  isOther:  boolean    // true when another item is being tapped (retract)
  onTap:    (id: string) => void
}

export const RadialMenuItem = forwardRef<HTMLButtonElement, RadialMenuItemProps>(
  function RadialMenuItem({ item, index, isOpen, isActive, tapPhase, isOther, onTap }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        className={styles.item}
        data-id={item.id}
        data-open={isOpen || undefined}
        data-tap-phase={tapPhase !== 'idle' ? tapPhase : undefined}
        data-tap-other={isOther || undefined}
        style={{
          '--angle':         `${item.angle - 90}deg`,
          '--stagger':       `${index * OPEN_STAGGER_MS}ms`,
          '--stagger-close': `${(MENU_ITEMS.length - 1 - index) * CLOSE_STAGGER_MS}ms`,
          '--tap-stagger':   `${index * TAP_RETRACT_STAGGER_MS}ms`,
        } as CSSProperties}
        aria-label={item.label}
        onClick={() => onTap(item.id)}
      >
        <span className={styles.itemBubble} data-active={isActive || undefined}>
          <span className={styles.itemIcon} aria-hidden="true">
            <MenuSectionIcon id={item.id} size={24} />
          </span>
        </span>
        <span className={styles.itemLabel} aria-hidden="true">
          {item.label}
        </span>
      </button>
    )
  },
)

/** Stroke-only icons kept for the fallback list (uses ItemIcon directly). */
export { MenuSectionIcon as ItemIcon } from './RadialMenuIcons'
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -30
```

Expected: errors only in `RadialMenu.tsx` and `AppShell.tsx` (ref type mismatch — fixed in Tasks 5–6), none in `RadialMenuItem.tsx` itself.

- [ ] **Step 3: Commit**

```bash
git add frontend/components/RadialMenuItem.tsx
git commit -m "feat(radial-menu): items become buttons with label-below-bubble, tap phase props, new icons"
```

---

## Task 5 — Update `components/RadialMenu.tsx`

**Files:**
- Modify: `frontend/components/RadialMenu.tsx`

Add tap state machine, `useRouter`/`usePathname`, update `firstItemRef` type, fix aria-labels, update satellite JSX to use new `.satellite` / `.satelliteBubble` / `.satelliteLabel` structure.

- [ ] **Step 1: Rewrite the file**

```tsx
// components/RadialMenu.tsx
'use client'

import { useEffect, useRef, type RefObject, type CSSProperties } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { MENU_ITEMS, TAP_FLY_DELAY_MS, TAP_NAVIGATE_DELAY_MS, TAP_TOTAL_MS } from '@/lib/constants'
import { RadialMenuItem, type TapPhase } from './RadialMenuItem'
import { MenuSectionIcon } from './RadialMenuIcons'
import styles from './RadialMenu.module.css'
import { useState } from 'react'

interface TapState {
  itemId: string | null
  phase:  TapPhase
}

interface RadialMenuProps {
  visible:              boolean
  isOpen:               boolean
  onOpen:               () => void
  onClose:              () => void
  onExitRequest:        () => void
  firstItemRef:         RefObject<HTMLButtonElement | null>
  firstFallbackItemRef: RefObject<HTMLAnchorElement | null>
  centerButtonRef:      RefObject<HTMLButtonElement | null>
}

export function RadialMenu({
  visible,
  isOpen,
  onOpen,
  onClose,
  onExitRequest,
  firstItemRef,
  firstFallbackItemRef,
  centerButtonRef,
}: RadialMenuProps) {
  const router   = useRouter()
  const pathname = usePathname()

  const [tapState, setTapState] = useState<TapState>({ itemId: null, phase: 'idle' })
  const tapTimeouts = useRef<ReturnType<typeof setTimeout>[]>([])

  function clearTapTimeouts() {
    tapTimeouts.current.forEach(clearTimeout)
    tapTimeouts.current = []
  }

  function handleItemTap(id: string) {
    if (tapState.phase !== 'idle') return
    clearTapTimeouts()

    setTapState({ itemId: id, phase: 'pressing' })

    const t1 = setTimeout(() => {
      setTapState({ itemId: id, phase: 'flying' })
    }, TAP_FLY_DELAY_MS)

    const t2 = setTimeout(() => {
      router.push(`/${id}`)
      setTapState({ itemId: id, phase: 'arriving' })
      onClose()
    }, TAP_NAVIGATE_DELAY_MS)

    const t3 = setTimeout(() => {
      setTapState({ itemId: null, phase: 'idle' })
    }, TAP_TOTAL_MS)

    tapTimeouts.current = [t1, t2, t3]
  }

  // Cancel tap animation if menu closes by other means (Escape, etc.)
  useEffect(() => {
    if (!isOpen && tapState.phase !== 'idle') {
      clearTapTimeouts()
      setTapState({ itemId: null, phase: 'idle' })
    }
  }, [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        const switcher = document.querySelector('.palette-switcher')
        if (switcher?.contains(e.target as Node)) return
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Cleanup timeouts on unmount
  useEffect(() => () => clearTapTimeouts(), [])

  const isTapping = tapState.phase !== 'idle'

  return (
    <nav
      className={`screen ${styles.root}`}
      aria-label="Navigazione principale"
      data-hidden={!visible || undefined}
      inert={!visible || undefined}
      aria-hidden={!visible || undefined}
      style={{
        '--bg-from': 'var(--gradient-start, #1E3A8A)',
        '--bg-to':   'var(--gradient-end,   #6D28D9)',
      } as CSSProperties}
    >
      {/* Decorative glows */}
      <div className={`${styles.glow} ${styles.glow1}`} data-glow aria-hidden="true" />
      <div className={`${styles.glow} ${styles.glow2}`} data-glow aria-hidden="true" />
      <div className={`${styles.glow} ${styles.glow3}`} data-glow aria-hidden="true" />

      {/* Items — inert when closed so Tab only reaches the center button */}
      <div
        className={styles.items}
        id="radial-items"
        inert={!isOpen || undefined}
      >
        {/* Radial layout: visible above 500 px */}
        <div className={styles.radialLayout}>
          {MENU_ITEMS.map((item, index) => {
            const isTapped   = tapState.itemId === item.id
            const phase: TapPhase = isTapped ? tapState.phase : 'idle'
            const sectionPath = `/${item.id}`
            const isActive    = pathname === sectionPath || pathname.startsWith(`${sectionPath}/`)

            return (
              <RadialMenuItem
                key={item.id}
                item={item}
                index={index}
                isOpen={isOpen}
                isActive={isActive}
                tapPhase={phase}
                isOther={isTapping && !isTapped}
                onTap={handleItemTap}
                ref={index === 0 ? firstItemRef : undefined}
              />
            )
          })}
        </div>

        {/* Linear fallback: visible below 500 px */}
        <ul className={styles.fallback} aria-label="Navigazione - lista">
          {MENU_ITEMS.map((item, index) => (
            <li key={item.id} className={styles.fallbackItem}>
              <Link
                href={`/${item.id}`}
                ref={index === 0 ? firstFallbackItemRef : undefined}
              >
                <span aria-hidden="true">
                  <MenuSectionIcon id={item.id} size={20} />
                </span>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Center toggle button */}
      <button
        ref={centerButtonRef}
        className={styles.center}
        type="button"
        onClick={isOpen ? onClose : onOpen}
        aria-expanded={isOpen}
        aria-controls="radial-items"
        aria-label={isOpen ? 'Chiudi il menu' : 'Apri il menu'}
        data-pulse={tapState.phase === 'arriving' || undefined}
      >
        <span className={styles.bars} aria-hidden="true">
          <span className={`${styles.bar} ${styles.barTop}`}    />
          <span className={`${styles.bar} ${styles.barBottom}`} />
        </span>
      </button>

      {/* Satellite row — visible only when menu is open */}
      {isOpen && (
        <div className={styles.satelliteRow}>
          <Link href="/settings" className={styles.satellite} aria-label="Impostazioni">
            <span className={styles.satelliteLabel} aria-hidden="true">Impostazioni</span>
            <span className={styles.satelliteBubble}>
              <MenuSectionIcon id="settings" size={20} />
            </span>
          </Link>
          <button
            type="button"
            className={styles.satellite}
            onClick={onExitRequest}
            aria-label="Esci"
          >
            <span className={styles.satelliteLabel} aria-hidden="true">Esci</span>
            <span className={styles.satelliteBubble}>
              <MenuSectionIcon id="exit" size={20} />
            </span>
          </button>
        </div>
      )}
    </nav>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -30
```

Expected: errors only in `AppShell.tsx` (ref type mismatch — fixed in Task 6).

- [ ] **Step 3: Commit**

```bash
git add frontend/components/RadialMenu.tsx
git commit -m "feat(radial-menu): tap state machine, router.push navigation, usePathname active, labelled satellites"
```

---

## Task 6 — Update `components/AppShell.tsx`

**Files:**
- Modify: `frontend/components/AppShell.tsx`

Change `firstItemRef` type from `HTMLAnchorElement` to `HTMLButtonElement` and update `getFirstMenuItemRef` accordingly.

- [ ] **Step 1: Edit the file**

Replace the entire file with:

```tsx
// components/AppShell.tsx
'use client'

import { useState, useRef, useEffect } from 'react'
import { useVaultContext } from '@/lib/vault/vault-context'
import { RadialMenu } from './RadialMenu'
import { ExitModal } from './ExitModal'

export type AppView = 'MENU_OPEN' | 'MENU_CLOSED'

interface AppShellProps {
  initialView: AppView
}

export function AppShell({ initialView }: AppShellProps) {
  const [view, setView]               = useState<AppView>(initialView)
  const [exitModalOpen, setExitModal] = useState(false)
  const { logout }                    = useVaultContext()

  const prevViewRef          = useRef<AppView | null>(null)
  const firstItemRef         = useRef<HTMLButtonElement | null>(null)
  const firstFallbackItemRef = useRef<HTMLAnchorElement | null>(null)
  const centerButtonRef      = useRef<HTMLButtonElement | null>(null)

  function getFirstMenuItemRef(): HTMLButtonElement | HTMLAnchorElement | null {
    if (typeof window === 'undefined') return firstItemRef.current
    const isFallback = window.matchMedia('(max-width: 500px)').matches
    return isFallback ? firstFallbackItemRef.current : firstItemRef.current
  }

  useEffect(() => {
    const prevView      = prevViewRef.current
    prevViewRef.current = view

    if (prevView === null) return
    if (prevView === view) return

    if (view === 'MENU_OPEN') {
      getFirstMenuItemRef()?.focus()
    } else if (view === 'MENU_CLOSED') {
      centerButtonRef.current?.focus()
    }
  }, [view])

  return (
    <>
      <RadialMenu
        visible={true}
        isOpen={view === 'MENU_OPEN'}
        onOpen={() => setView('MENU_OPEN')}
        onClose={() => setView('MENU_CLOSED')}
        onExitRequest={() => setExitModal(true)}
        firstItemRef={firstItemRef}
        firstFallbackItemRef={firstFallbackItemRef}
        centerButtonRef={centerButtonRef}
      />
      <ExitModal
        isOpen={exitModalOpen}
        onClose={() => setExitModal(false)}
        onConfirm={logout}
      />
    </>
  )
}
```

- [ ] **Step 2: Verify full TypeScript build passes**

```bash
cd frontend && npx tsc --noEmit 2>&1 | head -30
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/components/AppShell.tsx
git commit -m "feat(radial-menu): update firstItemRef type to HTMLButtonElement"
```

---

## Task 7 — Update `components/RadialMenu.test.tsx`

**Files:**
- Modify: `frontend/components/RadialMenu.test.tsx`

Add `next/navigation` mock, update aria-labels for center button, verify items render as buttons, add tap animation test.

- [ ] **Step 1: Rewrite the file**

```tsx
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import React, { createRef } from 'react'

// ── Mocks ─────────────────────────────────────────────────────────────────

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) =>
    <a href={href} {...props}>{children}</a>,
}))

const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter:   () => ({ push: mockPush }),
  usePathname: () => '/today',
}))

import { RadialMenu } from './RadialMenu'
import { MENU_ITEMS } from '@/lib/constants'

// ── Helper ────────────────────────────────────────────────────────────────

function setup(isOpen = false) {
  const onOpen         = vi.fn()
  const onClose        = vi.fn()
  const onExitRequest  = vi.fn()
  render(
    <RadialMenu
      visible={true}
      isOpen={isOpen}
      onOpen={onOpen}
      onClose={onClose}
      onExitRequest={onExitRequest}
      firstItemRef={createRef()}
      firstFallbackItemRef={createRef()}
      centerButtonRef={createRef()}
    />,
  )
  return { onOpen, onClose, onExitRequest }
}

beforeEach(() => { vi.clearAllMocks() })

// ── Tests ─────────────────────────────────────────────────────────────────

describe('RadialMenu', () => {

  it('1. renders a nav with aria-label "Navigazione principale"', () => {
    setup()
    expect(screen.getByRole('navigation', { name: 'Navigazione principale' })).toBeTruthy()
  })

  it('2. renders 6 radial items each with --angle CSS var and data-id', () => {
    setup()
    for (const item of MENU_ITEMS) {
      const el = document.querySelector(`[data-id="${item.id}"]`) as HTMLElement | null
      expect(el, `missing item ${item.id}`).toBeTruthy()
      const angle = el!.style.getPropertyValue('--angle')
      expect(angle, `--angle missing on ${item.id}`).not.toBe('')
      const expected = `${item.angle - 90}deg`
      expect(angle).toBe(expected)
    }
  })

  it('3. renders fallback list with 6 labelled links', () => {
    setup()
    const fallback = screen.getByRole('list', { name: 'Navigazione - lista' })
    expect(fallback).toBeTruthy()
    for (const item of MENU_ITEMS) {
      expect(fallback.querySelector(`a[href="/${item.id}"]`), `missing fallback link for ${item.id}`).toBeTruthy()
    }
  })

  it('4. palette CSS vars injected on root nav', () => {
    setup()
    const nav = screen.getByRole('navigation')
    expect(nav.style.getPropertyValue('--bg-from')).not.toBe('')
    expect(nav.style.getPropertyValue('--bg-to')).not.toBe('')
  })

  it('5. center button click calls onOpen when closed', () => {
    const { onOpen } = setup(false)
    fireEvent.click(screen.getByRole('button', { name: 'Apri il menu' }))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('6. center button click calls onClose when open', () => {
    const { onClose } = setup(true)
    fireEvent.click(screen.getByRole('button', { name: 'Chiudi il menu' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('7. Escape key calls onClose when menu is open', () => {
    const { onClose } = setup(true)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('8. Escape key does nothing when menu is already closed', () => {
    const { onClose } = setup(false)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('9. glow divs have data-glow attribute', () => {
    setup()
    const glows = document.querySelectorAll('[data-glow]')
    expect(glows.length).toBe(3)
  })

  it('10. satellite row is not present when menu is closed', () => {
    setup(false)
    expect(screen.queryByRole('link', { name: 'Impostazioni' })).toBeNull()
  })

  it('11. satellite row renders when menu is open', () => {
    setup(true)
    expect(screen.getByRole('link', { name: 'Impostazioni' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Esci' })).toBeTruthy()
  })

  it('12. Impostazioni satellite links to /settings', () => {
    setup(true)
    const link = screen.getByRole('link', { name: 'Impostazioni' })
    expect(link.getAttribute('href')).toBe('/settings')
  })

  it('13. Esci satellite calls onExitRequest', () => {
    const { onExitRequest } = setup(true)
    fireEvent.click(screen.getByRole('button', { name: 'Esci' }))
    expect(onExitRequest).toHaveBeenCalledOnce()
  })

  it('14. radial items render as buttons (not links)', () => {
    setup(true)
    for (const item of MENU_ITEMS) {
      const el = document.querySelector(`[data-id="${item.id}"]`)
      expect(el?.tagName.toLowerCase(), `${item.id} should be a button`).toBe('button')
    }
  })

  it('15. tapping an item sets data-tap-phase="pressing" then calls router.push after delay', async () => {
    vi.useFakeTimers()
    setup(true)

    const todayBtn = document.querySelector('[data-id="today"]') as HTMLElement
    fireEvent.click(todayBtn)

    // pressing phase set synchronously
    expect(todayBtn.getAttribute('data-tap-phase')).toBe('pressing')

    // after TAP_NAVIGATE_DELAY_MS router.push fires
    await act(async () => { vi.advanceTimersByTime(620) })
    expect(mockPush).toHaveBeenCalledWith('/today')

    vi.useRealTimers()
  })

})
```

- [ ] **Step 2: Run the tests**

```bash
cd frontend && npx vitest run components/RadialMenu.test.tsx 2>&1
```

Expected: all 15 tests pass.

- [ ] **Step 3: If tests pass, commit**

```bash
git add frontend/components/RadialMenu.test.tsx
git commit -m "test(radial-menu): add next/navigation mock, update aria-labels, add tap animation test"
```

- [ ] **Step 4: If any test fails, diagnose before changing anything**

Read the error output carefully. Common failures:
- `'Apri il menu'` not found → check center button aria-label in `RadialMenu.tsx`
- `router.push` not called → check `TAP_NAVIGATE_DELAY_MS` constant value and timer advance
- `data-tap-phase` not set → check `handleItemTap` and state setter in `RadialMenu.tsx`

Fix the root cause in the relevant file, then re-run tests.

---

## Verification

After all tasks are complete:

```bash
cd frontend && npx tsc --noEmit && npx vitest run components/RadialMenu.test.tsx
```

Expected: `0 errors`, `15 passed`.

Manual smoke-test checklist:
- [ ] Open radial menu on desktop (≥500px): 6 items appear with icon + label
- [ ] Active section item has brighter bubble
- [ ] Tap an item: pressing → retract → fly → navigate
- [ ] Satellite row shows "Impostazioni" and "Esci" with labels to the left of their bubbles
- [ ] 2-bar hamburger animates to X when menu opens
- [ ] On mobile (<500px): fallback pill list still works
- [ ] `prefers-reduced-motion`: no spring/fly animation, plain fade only
