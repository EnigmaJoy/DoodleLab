# Æra Pocket Phase 1 — Workspace & Pocket Infrastructure

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Introduce Æra Pocket (mobile-viewport shell) alongside the existing Workspace, sharing all providers, vault, repositories, and design tokens. Implement PocketHome, ExpenseCapture (UI + stub save), and VoiceCapture (text fallback, saves to InboxRepository).

**Architecture:** `useExperienceMode` hook determines viewport mode (pocket / workspace-compact / workspace-full). `ExperienceResolver` at `/` mounts `PocketShell` or `AppShell`. `WorkspaceOnly` guard wraps existing workspace pages to show a friendly notice on small viewports. `PocketCaptureContext` tracks active capture state to prevent premature experience switches. AppGate passes a `?next=` callbackUrl to `/unlock` so post-unlock redirect returns to the intended Pocket route.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript strict, TailwindCSS 4, CSS Modules, Vitest + Testing Library. No new dependencies.

---

## Verified architecture facts (do not re-derive)

- Design system is at `frontend/design-system/` (not `components/design-system/`)
- `AppShell` at `components/AppShell.tsx` — thin component, only owns `AppView` state and RadialMenu
- Root page `app/page.tsx` is a **server component** that reads `searchParams` and renders `<AppShell>`
- Provider tree in `app/providers.tsx`: `SessionProvider > VaultProvider > AppGate > PreferencesProvider`
- AppGate redirects `locked` vault to `/unlock` (line 135 of `vault-context.tsx`) — **no callbackUrl yet**
- `unlock/page.tsx` is `export default function UnlockPage()` at line 202; redirects to `'/?view=menu'` at lines 233 and 329
- `store.ts` `getStorageAdapter()` returns `_adapter ?? _fallback` where `_fallback = new LocalStorageAdapter()` (unencrypted) — capture routes must only run after vault is unlocked (AppGate enforces this)
- `InboxRepository.capture(text, source)` stores text-only items; `source: 'pocket-voice'` is valid immediately
- CSS path alias `@/*` resolves from `frontend/` root (confirmed in `tsconfig.json`)
- CSS Modules are stubbed in Vitest via identity proxy; no special setup needed for new `.module.css` files
- `vitest.setup.ts` only imports `@testing-library/jest-dom`

## Security constraints (never violate)

1. **Capture routes must not bypass AppGate.** `/capture/expense` and `/capture/voice` are protected by the existing AppGate; no additional auth layer needed, but `VAULT_PATHS` and `AUTH_PATHS` in `vault-context.tsx` must NOT include these paths.
2. **Never write to `LocalStorageAdapter` from capture screens.** VoiceCapture checks vault state before calling `InboxRepository.capture()`. If vault is somehow locked at save time, show an error.
3. **callbackUrl open-redirect prevention.** The `?next=` param passed to `/unlock` must be validated: relative path, starts with `/`, not `//`, no `://`, not `/login` / `/setup` / `/unlock`.

## DECISION log (defaults implemented; each has a TODO comment)

| ID | Decision | Default used in Phase 1 |
|---|---|---|
| D-01 | Landscape phone rule | width 768–930 AND height < 500 → pocket |
| D-02 | A6 Annulla | Removes toast (no BudgetRepository to undo yet) |
| D-03 | Voice engine | None available → go straight to text fallback (B6) |
| D-04 | Max recording duration | 3 min — TODO, not enforced (no audio yet) |
| D-05 | Duplicate receipt rule | Not applicable (receipt scanning not in scope) |
| D-06 | Toast duration | `TOAST_DURATION_MS = 6000` exported constant |

---

## File map

**New files:**
```
frontend/lib/hooks/use-experience-mode.ts
frontend/lib/hooks/use-experience-mode.test.ts
frontend/lib/pocket-capture-context.tsx
frontend/lib/pocket-capture-context.test.tsx
frontend/components/ExperienceResolver.tsx
frontend/components/WorkspaceOnly.tsx
frontend/components/WorkspaceOnly.module.css
frontend/components/WorkspaceOnly.test.tsx
frontend/components/pocket/PocketShell.tsx
frontend/components/pocket/PocketShell.module.css
frontend/components/pocket/PocketToast.tsx
frontend/components/pocket/PocketToast.module.css
frontend/components/pocket/PocketToast.test.tsx
frontend/components/pocket/ExperienceSwitchBanner.tsx
frontend/components/pocket/ExperienceSwitchBanner.module.css
frontend/components/pocket/ExpenseCapture.tsx
frontend/components/pocket/ExpenseCapture.module.css
frontend/components/pocket/ExpenseCapture.test.tsx
frontend/components/pocket/VoiceCapture.tsx
frontend/components/pocket/VoiceCapture.module.css
frontend/components/pocket/VoiceCapture.test.tsx
frontend/app/capture/expense/page.tsx
frontend/app/capture/voice/page.tsx
```

**Modified files:**
```
frontend/app/globals.css                     add Pocket design tokens
frontend/app/page.tsx                        use ExperienceResolver
frontend/app/providers.tsx                   add PocketCaptureProvider
frontend/lib/vault/vault-context.tsx         callbackUrl in AppGate
frontend/app/unlock/page.tsx                 read ?next= and redirect; Suspense wrap
frontend/app/today/page.tsx                  wrap in WorkspaceOnly
frontend/app/calendar/page.tsx               wrap in WorkspaceOnly
frontend/app/board/page.tsx                  wrap in WorkspaceOnly
frontend/app/board/[id]/page.tsx             wrap in WorkspaceOnly
frontend/app/inbox/page.tsx                  wrap in WorkspaceOnly
frontend/app/notebook/page.tsx               wrap in WorkspaceOnly
frontend/app/exercises/page.tsx              wrap in WorkspaceOnly
```

---

## Task 1 — Pocket design tokens

**Files:**
- Modify: `frontend/app/globals.css` (after the existing `:root` block, before `PALETTE GRADIENT OVERRIDES`)

- [ ] **Step 1: Add Pocket token block to globals.css**

Insert after line 38 (`@media (max-width: 499px) { :root { --app-header-h: 64px; } }`) and before the palette section:

```css
/* ============================================================
   POCKET DESIGN TOKENS
   Shared by PocketShell, ExpenseCapture, VoiceCapture, PocketToast.
   ============================================================ */

:root {
  /* Paper surface (warm white for user-writable content) */
  --pocket-ink:          #2A2320;
  --pocket-paper:        #FFFDF5;
  --pocket-paper-shadow: 0 18px 40px rgba(10,10,40,0.22);

  /* Glass for small controls on the gradient */
  --pocket-glass:        rgba(255,255,255,0.16);
  --pocket-glass-border: rgba(255,255,255,0.22);

  /* Motion */
  --pocket-easing:       cubic-bezier(0.22, 1, 0.36, 1);

  /* Layout */
  --pocket-margin-h:     20px;
  --pocket-bg-angle:     165deg;
}
```

- [ ] **Step 2: Verify no existing test breaks**

```bash
cd frontend && pnpm test --run 2>&1 | tail -20
```

Expected: all tests pass (this is a CSS-only addition).

---

## Task 2 — `useExperienceMode` hook

**Files:**
- Create: `frontend/lib/hooks/use-experience-mode.ts`
- Create: `frontend/lib/hooks/use-experience-mode.test.ts`

- [ ] **Step 1: Create the hook**

```typescript
// lib/hooks/use-experience-mode.ts
'use client'

import { useState, useEffect } from 'react'

export type ExperienceMode = 'pocket' | 'workspace-compact' | 'workspace-full'

/**
 * Returns null during SSR and before the first client paint (safe default to
 * avoid hydration mismatch). After mount, reflects viewport:
 *   < 768 px                                   → 'pocket'
 *   768–1023 px                                → 'workspace-compact'
 *   ≥ 1024 px                                  → 'workspace-full'
 *
 * Landscape-phone override (D-01): width in 768-930 AND height < 500 px
 * stays 'pocket', so capture screens are not interrupted by orientation change.
 */
export function useExperienceMode(): ExperienceMode | null {
  const [mode, setMode] = useState<ExperienceMode | null>(null)

  useEffect(() => {
    function update() {
      setMode(resolveMode(window.innerWidth, window.innerHeight))
    }

    update()

    const mqlPocket    = window.matchMedia('(max-width: 767px)')
    const mqlWorkspace = window.matchMedia('(min-width: 1024px)')

    mqlPocket.addEventListener('change', update)
    mqlWorkspace.addEventListener('change', update)

    // ResizeObserver catches foldable hinge transitions and orientation changes
    // that don't always fire matchMedia events on all Android fold browsers.
    const ro = new ResizeObserver(update)
    ro.observe(document.documentElement)

    return () => {
      mqlPocket.removeEventListener('change', update)
      mqlWorkspace.removeEventListener('change', update)
      ro.disconnect()
    }
  }, [])

  return mode
}

/**
 * Pure function — easy to unit-test and to adjust thresholds.
 * // TODO (D-01): tune landscape-phone width range (currently 768-930) if needed.
 */
export function resolveMode(width: number, height: number): ExperienceMode {
  const isLandscapePhone = width >= 768 && width <= 930 && height < 500
  if (width < 768 || isLandscapePhone) return 'pocket'
  if (width < 1024)                    return 'workspace-compact'
  return 'workspace-full'
}
```

- [ ] **Step 2: Write tests**

```typescript
// lib/hooks/use-experience-mode.test.ts
import { renderHook, act } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { resolveMode, useExperienceMode } from './use-experience-mode'

// ── resolveMode (pure, no mocks needed) ───────────────────────────────────────

describe('resolveMode', () => {
  it('pocket at 390×844 (phone portrait)',  () => expect(resolveMode(390,  844)).toBe('pocket'))
  it('pocket at 767×844',                   () => expect(resolveMode(767,  844)).toBe('pocket'))
  it('workspace-compact at 768×1024',       () => expect(resolveMode(768, 1024)).toBe('workspace-compact'))
  it('workspace-compact at 1023×768',       () => expect(resolveMode(1023, 768)).toBe('workspace-compact'))
  it('workspace-full at 1024×768',          () => expect(resolveMode(1024, 768)).toBe('workspace-full'))
  it('workspace-full at 1440×900',          () => expect(resolveMode(1440, 900)).toBe('workspace-full'))
  // Landscape-phone override
  it('pocket for 844×390 (phone landscape)', () => expect(resolveMode(844, 390)).toBe('pocket'))
  it('pocket for 926×428 (iPhone Max landscape)', () => expect(resolveMode(926, 428)).toBe('pocket'))
  // Tablet landscape is NOT overridden
  it('workspace-full for 1024×768 (tablet landscape)', () => expect(resolveMode(1024, 768)).toBe('workspace-full'))
  // Edge: width 931 is NOT in landscape-phone range → workspace-compact
  it('workspace-compact for 931×400',       () => expect(resolveMode(931, 400)).toBe('workspace-compact'))
})

// ── useExperienceMode (hook, needs mocks) ─────────────────────────────────────

function mockViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth',  { writable: true, configurable: true, value: width })
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height })

  const makeMediaQueryList = (matches: boolean) => ({
    matches,
    addEventListener:    vi.fn(),
    removeEventListener: vi.fn(),
  })

  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    if (query === '(max-width: 767px)')  return makeMediaQueryList(width < 768)  as unknown as MediaQueryList
    if (query === '(min-width: 1024px)') return makeMediaQueryList(width >= 1024) as unknown as MediaQueryList
    return makeMediaQueryList(false) as unknown as MediaQueryList
  })

  global.ResizeObserver = vi.fn().mockImplementation(() => ({
    observe:    vi.fn(),
    disconnect: vi.fn(),
  }))
}

describe('useExperienceMode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('returns pocket at 390px wide', () => {
    mockViewport(390, 844)
    const { result } = renderHook(() => useExperienceMode())
    expect(result.current).toBe('pocket')
  })

  it('returns workspace-compact at 768px wide', () => {
    mockViewport(768, 1024)
    const { result } = renderHook(() => useExperienceMode())
    expect(result.current).toBe('workspace-compact')
  })

  it('returns workspace-full at 1024px wide', () => {
    mockViewport(1024, 768)
    const { result } = renderHook(() => useExperienceMode())
    expect(result.current).toBe('workspace-full')
  })

  it('registers change listeners and ResizeObserver', () => {
    mockViewport(390, 844)
    const addSpy = vi.fn()
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      addEventListener:    addSpy,
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList)
    global.ResizeObserver = vi.fn().mockImplementation(() => ({
      observe:    vi.fn(),
      disconnect: vi.fn(),
    }))

    renderHook(() => useExperienceMode())
    // Two matchMedia calls (pocket + workspace) each register one listener
    expect(addSpy).toHaveBeenCalledTimes(2)
  })

  it('cleans up listeners and ResizeObserver on unmount', () => {
    mockViewport(390, 844)
    const removeSpy    = vi.fn()
    const disconnectSpy = vi.fn()

    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches:             true,
      addEventListener:    vi.fn(),
      removeEventListener: removeSpy,
    } as unknown as MediaQueryList)
    global.ResizeObserver = vi.fn().mockImplementation(() => ({
      observe:    vi.fn(),
      disconnect: disconnectSpy,
    }))

    const { unmount } = renderHook(() => useExperienceMode())
    unmount()
    expect(removeSpy).toHaveBeenCalledTimes(2)
    expect(disconnectSpy).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 3: Run the new tests**

```bash
cd frontend && pnpm test --run lib/hooks/use-experience-mode.test.ts
```

Expected: 14 tests pass.

---

## Task 3 — `WorkspaceOnly` guard

**Files:**
- Create: `frontend/components/WorkspaceOnly.tsx`
- Create: `frontend/components/WorkspaceOnly.module.css`
- Create: `frontend/components/WorkspaceOnly.test.tsx`

- [ ] **Step 1: Create the component**

```tsx
// components/WorkspaceOnly.tsx
'use client'

import Link from 'next/link'
import { useExperienceMode } from '@/lib/hooks/use-experience-mode'
import styles from './WorkspaceOnly.module.css'

interface WorkspaceOnlyProps {
  children: React.ReactNode
}

/**
 * Renders children only when viewport ≥ 768 px (workspace modes).
 * On pocket viewports, shows a friendly notice with a link back to Pocket home.
 *
 * NOT a security gate — authentication and vault rules are enforced by AppGate.
 * No redirect loop risk: returns to '/' (PocketShell), not to this same page.
 */
export function WorkspaceOnly({ children }: WorkspaceOnlyProps) {
  const mode = useExperienceMode()

  // null: SSR or resolving — gradient screen matches AppGate's loading state
  if (mode === null) return <div className={styles.gateScreen} aria-hidden="true" />

  if (mode === 'pocket') {
    return (
      <div className={styles.notice}>
        <div className={styles.card} role="main">
          <span className={styles.icon} aria-hidden="true">
            {/* Expand icon */}
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M5 12V5h7M20 5h7v7M27 20v7h-7M12 27H5v-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
          <h1 className={styles.title}>Schermata non disponibile</h1>
          <p className={styles.body}>
            Questa sezione di Æra è disponibile su uno schermo più grande.
            Puoi continuare a usare Æra Pocket per registrare spese e catturare pensieri.
          </p>
          <Link href="/" className={styles.action}>
            Torna a Æra Pocket
          </Link>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
```

- [ ] **Step 2: Create the CSS module**

```css
/* components/WorkspaceOnly.module.css */

.gateScreen {
  position: fixed;
  inset: 0;
  background: linear-gradient(
    135deg,
    var(--gradient-start, #1E3A8A),
    var(--gradient-end,   #6D28D9)
  );
}

.notice {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding:
    calc(env(safe-area-inset-top,    0px) + 24px)
    calc(env(safe-area-inset-right,  0px) + 20px)
    calc(env(safe-area-inset-bottom, 0px) + 24px)
    calc(env(safe-area-inset-left,   0px) + 20px);
  background: linear-gradient(
    var(--pocket-bg-angle, 165deg),
    var(--gradient-start,  #1E3A8A),
    var(--gradient-end,    #6D28D9)
  );
}

.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 32px 24px;
  border-radius: 28px;
  background: var(--pocket-paper, #FFFDF5);
  box-shadow: var(--pocket-paper-shadow, 0 18px 40px rgba(10,10,40,0.22));
  max-width: 320px;
  text-align: center;
}

.icon {
  color: var(--pocket-ink, #2A2320);
  opacity: 0.55;
}

.title {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 20px;
  font-weight: 700;
  color: var(--pocket-ink, #2A2320);
  margin: 0;
  line-height: 1.3;
}

.body {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 15px;
  font-weight: 400;
  color: rgba(42, 35, 32, 0.68);
  margin: 0;
  line-height: 1.6;
}

.action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  padding: 0 24px;
  border-radius: 24px;
  background: var(--pocket-ink, #2A2320);
  color: var(--pocket-paper, #FFFDF5);
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  transition: opacity 150ms ease;
  margin-top: 4px;
}

.action:hover          { opacity: 0.85; }
.action:active         { opacity: 0.72; }
.action:focus-visible  {
  outline: 2px solid var(--pocket-ink, #2A2320);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .action { transition: none; }
}
```

- [ ] **Step 3: Write tests**

```tsx
// components/WorkspaceOnly.test.tsx
import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, afterEach } from 'vitest'
import { WorkspaceOnly } from './WorkspaceOnly'

// Mock useExperienceMode
vi.mock('@/lib/hooks/use-experience-mode', () => ({
  useExperienceMode: vi.fn(),
}))

import { useExperienceMode } from '@/lib/hooks/use-experience-mode'
const mockMode = useExperienceMode as ReturnType<typeof vi.fn>

afterEach(() => vi.clearAllMocks())

describe('WorkspaceOnly', () => {
  it('renders gradient screen when mode is null (SSR)', () => {
    mockMode.mockReturnValue(null)
    const { container } = render(<WorkspaceOnly><p>content</p></WorkspaceOnly>)
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy()
    expect(screen.queryByText('content')).toBeNull()
  })

  it('renders notice when mode is pocket', () => {
    mockMode.mockReturnValue('pocket')
    render(<WorkspaceOnly><p>workspace content</p></WorkspaceOnly>)
    expect(screen.getByText('Schermata non disponibile')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Torna a Æra Pocket/i })).toHaveAttribute('href', '/')
    expect(screen.queryByText('workspace content')).toBeNull()
  })

  it('renders children when mode is workspace-compact', () => {
    mockMode.mockReturnValue('workspace-compact')
    render(<WorkspaceOnly><p data-testid="ws">workspace content</p></WorkspaceOnly>)
    expect(screen.getByTestId('ws')).toBeTruthy()
  })

  it('renders children when mode is workspace-full', () => {
    mockMode.mockReturnValue('workspace-full')
    render(<WorkspaceOnly><p data-testid="ws">workspace content</p></WorkspaceOnly>)
    expect(screen.getByTestId('ws')).toBeTruthy()
  })

  it('notice has role="main" for accessibility', () => {
    mockMode.mockReturnValue('pocket')
    render(<WorkspaceOnly><p>x</p></WorkspaceOnly>)
    expect(screen.getByRole('main')).toBeTruthy()
  })
})
```

- [ ] **Step 4: Run tests**

```bash
cd frontend && pnpm test --run components/WorkspaceOnly.test.tsx
```

Expected: 5 tests pass.

---

## Task 4 — `PocketCaptureContext`

**Files:**
- Create: `frontend/lib/pocket-capture-context.tsx`
- Create: `frontend/lib/pocket-capture-context.test.tsx`

- [ ] **Step 1: Create the context**

```tsx
// lib/pocket-capture-context.tsx
'use client'

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react'

interface PocketCaptureContextValue {
  /** True while at least one capture form is in a dirty/active state. */
  isCaptureActive: boolean
  /**
   * Signal that a capture has started. Returns a cleanup function that
   * signals the capture has ended. Call the cleanup in a useEffect return.
   */
  beginCapture: () => () => void
}

const PocketCaptureContext = createContext<PocketCaptureContextValue>({
  isCaptureActive: false,
  beginCapture:    () => () => {},
})

export function PocketCaptureProvider({ children }: { children: ReactNode }) {
  const [activeCount, setActiveCount] = useState(0)

  const beginCapture = useCallback((): (() => void) => {
    setActiveCount(n => n + 1)
    let released = false
    return () => {
      if (released) return
      released = true
      setActiveCount(n => n - 1)
    }
  }, [])

  return (
    <PocketCaptureContext.Provider
      value={{ isCaptureActive: activeCount > 0, beginCapture }}
    >
      {children}
    </PocketCaptureContext.Provider>
  )
}

export function usePocketCapture(): PocketCaptureContextValue {
  return useContext(PocketCaptureContext)
}
```

- [ ] **Step 2: Write tests**

```tsx
// lib/pocket-capture-context.test.tsx
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect } from 'vitest'
import { PocketCaptureProvider, usePocketCapture } from './pocket-capture-context'

function TestConsumer() {
  const { isCaptureActive, beginCapture } = usePocketCapture()
  return (
    <div>
      <span data-testid="active">{String(isCaptureActive)}</span>
      <button onClick={() => { const end = beginCapture(); window.__endCapture = end }}>
        Begin
      </button>
      <button onClick={() => window.__endCapture?.()}>End</button>
    </div>
  )
}

declare global { interface Window { __endCapture?: () => void } }

describe('PocketCaptureContext', () => {
  it('isCaptureActive is false initially', () => {
    render(<PocketCaptureProvider><TestConsumer /></PocketCaptureProvider>)
    expect(screen.getByTestId('active').textContent).toBe('false')
  })

  it('becomes true after beginCapture', async () => {
    render(<PocketCaptureProvider><TestConsumer /></PocketCaptureProvider>)
    await userEvent.click(screen.getByText('Begin'))
    expect(screen.getByTestId('active').textContent).toBe('true')
  })

  it('becomes false after the cleanup is called', async () => {
    render(<PocketCaptureProvider><TestConsumer /></PocketCaptureProvider>)
    await userEvent.click(screen.getByText('Begin'))
    await userEvent.click(screen.getByText('End'))
    expect(screen.getByTestId('active').textContent).toBe('false')
  })

  it('cleanup is idempotent (calling twice does not go negative)', async () => {
    render(<PocketCaptureProvider><TestConsumer /></PocketCaptureProvider>)
    await userEvent.click(screen.getByText('Begin'))
    await userEvent.click(screen.getByText('End'))
    await userEvent.click(screen.getByText('End')) // second call
    expect(screen.getByTestId('active').textContent).toBe('false')
  })
})
```

- [ ] **Step 3: Run tests**

```bash
cd frontend && pnpm test --run lib/pocket-capture-context.test.tsx
```

Expected: 4 tests pass.

---

## Task 5 — `ExperienceResolver`

**Files:**
- Create: `frontend/components/ExperienceResolver.tsx`

No dedicated test file needed: tested implicitly via the page and integration.
WorkspaceOnly and useExperienceMode are already tested.

- [ ] **Step 1: Create the component**

```tsx
// components/ExperienceResolver.tsx
'use client'

import { useExperienceMode }  from '@/lib/hooks/use-experience-mode'
import { usePocketCapture }   from '@/lib/pocket-capture-context'
import { AppShell }           from '@/components/AppShell'
import { PocketShell }        from '@/components/pocket/PocketShell'
import type { AppView }       from '@/components/AppShell'

interface ExperienceResolverProps {
  /** Initial view for WorkspaceShell — derived from searchParams server-side. */
  workspaceInitialView: AppView
}

/**
 * Mounted at `/`. Decides which shell to render.
 *
 * While mode is null (SSR + first paint), renders a gradient screen identical
 * to AppGate's loading state — avoids hydration mismatch and prevents the
 * wrong shell from flashing before the viewport is known.
 *
 * When a capture is active and the viewport expands to workspace range, the
 * switch is deferred: PocketShell stays mounted and shows ExperienceSwitchBanner.
 * The switch happens when isCaptureActive returns to false.
 */
export function ExperienceResolver({ workspaceInitialView }: ExperienceResolverProps) {
  const mode              = useExperienceMode()
  const { isCaptureActive } = usePocketCapture()

  if (mode === null) {
    return (
      <div
        style={{
          position:   'fixed',
          inset:      0,
          background: 'linear-gradient(135deg, var(--gradient-start, #1E3A8A), var(--gradient-end, #6D28D9))',
        }}
        aria-hidden="true"
      />
    )
  }

  // If a capture is active and the viewport just expanded, stay in Pocket.
  // PocketShell renders ExperienceSwitchBanner internally when mode !== 'pocket'.
  if (mode === 'pocket' || isCaptureActive) {
    return <PocketShell expandedMode={mode !== 'pocket' ? mode : undefined} />
  }

  return <AppShell initialView={workspaceInitialView} />
}
```

---

## Task 6 — `PocketShell` and `PocketShell.module.css`

**Files:**
- Create: `frontend/components/pocket/PocketShell.tsx`
- Create: `frontend/components/pocket/PocketShell.module.css`

- [ ] **Step 1: Create the CSS module**

```css
/* components/pocket/PocketShell.module.css */

/* Root: full-viewport gradient */
.root {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(
    var(--pocket-bg-angle, 165deg),
    var(--gradient-start,  #1E3A8A),
    var(--gradient-end,    #6D28D9)
  );
  position: relative;
  overflow: hidden;
}

/* Ambient glow — top-left, using glow-1 color */
.glow {
  position: absolute;
  pointer-events: none;
  width: 300px;
  height: 300px;
  top: -80px;
  left: -80px;
  border-radius: 50%;
  background: var(--glow-1, #818CF8);
  filter: blur(90px);
  opacity: 0.28;
  /* no animation — matches spec (no decorative motion on the glow itself) */
}

/* Safe-area aware inner wrapper */
.inner {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding-top:    calc(env(safe-area-inset-top,    0px) + 20px);
  padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 24px);
  padding-left:   calc(env(safe-area-inset-left,   0px) + var(--pocket-margin-h, 20px));
  padding-right:  calc(env(safe-area-inset-right,  0px) + var(--pocket-margin-h, 20px));
}

/* Header row */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

/* Logo */
.logo {
  display: flex;
  align-items: baseline;
  gap: 4px;
  text-decoration: none;
  user-select: none;
}

.logoMark {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 20px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.5px;
}

.logoWord {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 17px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.85);
  letter-spacing: -0.2px;
}

/* Header right side */
.headerActions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* "Raccolta" chip */
.raccoltaChip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: 18px;
  background: var(--pocket-glass, rgba(255,255,255,0.16));
  backdrop-filter: blur(16px) saturate(140%);
  box-shadow: inset 0 0 0 1px var(--pocket-glass-border, rgba(255,255,255,0.22));
  border: none;
  cursor: pointer;
  color: #ffffff;
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-decoration: none;
  text-transform: uppercase;
  transition: background 200ms ease;
}

.raccoltaChip:hover         { background: rgba(255,255,255,0.24); }
.raccoltaChip:focus-visible  {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}

/* Lock now button */
.lockBtn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 24px;
  background: var(--pocket-glass, rgba(255,255,255,0.16));
  backdrop-filter: blur(16px) saturate(140%);
  box-shadow: inset 0 0 0 1px var(--pocket-glass-border, rgba(255,255,255,0.22));
  border: none;
  cursor: pointer;
  color: #ffffff;
  transition: background 200ms ease;
}

.lockBtn:hover         { background: rgba(255,255,255,0.26); }
.lockBtn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}
.lockBtn:active        { transform: scale(0.97); }

/* Title area */
.titleArea {
  margin-top: 40px;
  flex: 1;
}

.title {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 28px;
  font-weight: 700;
  color: #ffffff;
  line-height: 1.2;
  letter-spacing: -0.6px;
  margin: 0 0 10px;
}

.subtitle {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 17px;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.76);
  line-height: 1.5;
  margin: 0;
}

/* Action cards */
.cards {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 32px;
}

/* Paper card */
.card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  min-height: 76px;
  border-radius: 28px;
  background: var(--pocket-paper, #FFFDF5);
  box-shadow: var(--pocket-paper-shadow, 0 18px 40px rgba(10,10,40,0.22));
  border: none;
  cursor: pointer;
  text-decoration: none;
  transition: transform var(--pocket-easing, cubic-bezier(0.22, 1, 0.36, 1)) 120ms,
              box-shadow ease 120ms;
}

.card:active {
  transform: scale(0.97);
  box-shadow: 0 8px 20px rgba(10,10,40,0.16);
}

.card:focus-visible {
  outline: 2px solid var(--pocket-ink, #2A2320);
  outline-offset: 3px;
}

/* Icon circle */
.cardIcon {
  flex-shrink: 0;
  width: 52px;
  height: 52px;
  border-radius: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cardIconInk {
  background: var(--pocket-ink, #2A2320);
  color: var(--pocket-paper, #FFFDF5);
}

.cardIconGradient {
  /* Uses the palette's --gradient-end for the accent color of the voice card */
  background: var(--gradient-end, #6D28D9);
  color: #ffffff;
}

/* Card text */
.cardText {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.cardTitle {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 17px;
  font-weight: 600;
  color: var(--pocket-ink, #2A2320);
  line-height: 1.3;
}

.cardSubtitle {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 13px;
  font-weight: 400;
  color: rgba(42, 35, 32, 0.58);
  line-height: 1.4;
}

/* Chevron */
.cardChevron {
  flex-shrink: 0;
  color: rgba(42, 35, 32, 0.32);
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .card         { transition: none; }
  .card:active  { transform: none; }
  .lockBtn:active { transform: none; }
}
```

- [ ] **Step 2: Create the component**

```tsx
// components/pocket/PocketShell.tsx
'use client'

import Link              from 'next/link'
import { useVaultContext } from '@/lib/vault/vault-context'
import { useExperienceMode } from '@/lib/hooks/use-experience-mode'
import { ExperienceSwitchBanner } from './ExperienceSwitchBanner'
import styles from './PocketShell.module.css'

// Inline SVG icons — no external dependency

function ReceiptIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path
        d="M5 2h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V3a1 1 0 0 1 1-1Z"
        stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"
      />
      <path d="M8 8h6M8 12h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  )
}

function MicIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <rect x="8" y="2" width="6" height="10" rx="3" stroke="currentColor" strokeWidth="1.6"/>
      <path
        d="M5 10a6 6 0 0 0 12 0M11 16v3M8 19h6"
        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
      />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="4" y="9" width="12" height="9" rx="2" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M7 9V6a3 3 0 0 1 6 0v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

interface PocketShellProps {
  /**
   * Set by ExperienceResolver when the viewport has expanded beyond pocket range
   * while a capture is active. PocketShell shows ExperienceSwitchBanner in this case.
   */
  expandedMode?: 'workspace-compact' | 'workspace-full'
}

export function PocketShell({ expandedMode }: PocketShellProps = {}) {
  const { lock } = useVaultContext()

  return (
    <div className={styles.root}>
      <div className={styles.glow} aria-hidden="true" />

      {/* Experience switch banner — shown when mode expanded during capture */}
      {expandedMode && (
        <ExperienceSwitchBanner captureType="expense" />
      )}

      <div className={styles.inner}>
        {/* ── Header ── */}
        <header className={styles.header}>
          {/* Logo */}
          <span className={styles.logo} aria-label="Æra">
            <span className={styles.logoMark} aria-hidden="true">Æ</span>
            <span className={styles.logoWord} aria-hidden="true">æra</span>
          </span>

          <div className={styles.headerActions}>
            {/*
             * Raccolta chip — links to the collection page (future).
             * TODO: replace 0 with real count from BudgetRepository + InboxRepository
             *       when those features are implemented.
             */}
            <Link
              href="/"
              className={styles.raccoltaChip}
              aria-label="Raccolta — elementi da verificare"
            >
              Raccolta
            </Link>

            {/* Lock button */}
            <button
              type="button"
              className={styles.lockBtn}
              onClick={lock}
              aria-label="Blocca ora"
            >
              <LockIcon />
            </button>
          </div>
        </header>

        {/* ── Title ── */}
        <div className={styles.titleArea}>
          <h1 className={styles.title}>Cattura il momento.</h1>
          <p className={styles.subtitle}>
            Una spesa o un pensiero: al resto pensa Æra.
          </p>
        </div>

        {/* ── Action cards ── */}
        <nav className={styles.cards} aria-label="Azioni rapide Pocket">
          <Link href="/capture/expense" className={styles.card}>
            <span className={`${styles.cardIcon} ${styles.cardIconInk}`}>
              <ReceiptIcon />
            </span>
            <span className={styles.cardText}>
              <span className={styles.cardTitle}>Registra una spesa</span>
              <span className={styles.cardSubtitle}>Scontrino o solo importo</span>
            </span>
            <span className={styles.cardChevron}><ChevronIcon /></span>
          </Link>

          <Link href="/capture/voice" className={styles.card}>
            <span className={`${styles.cardIcon} ${styles.cardIconGradient}`}>
              <MicIcon />
            </span>
            <span className={styles.cardText}>
              <span className={styles.cardTitle}>Cattura un pensiero</span>
              <span className={styles.cardSubtitle}>Scrivi: finisce nella tua Inbox</span>
            </span>
            <span className={styles.cardChevron}><ChevronIcon /></span>
          </Link>
        </nav>
      </div>
    </div>
  )
}
```

---

## Task 7 — `PocketToast`

**Files:**
- Create: `frontend/components/pocket/PocketToast.tsx`
- Create: `frontend/components/pocket/PocketToast.module.css`
- Create: `frontend/components/pocket/PocketToast.test.tsx`

- [ ] **Step 1: Create the CSS module**

```css
/* components/pocket/PocketToast.module.css */

.root {
  position: fixed;
  left:   calc(env(safe-area-inset-left,   0px) + 16px);
  right:  calc(env(safe-area-inset-right,  0px) + 16px);
  bottom: calc(env(safe-area-inset-bottom, 0px) + 20px);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 20px;
  background: var(--pocket-paper, #FFFDF5);
  box-shadow: var(--pocket-paper-shadow, 0 18px 40px rgba(10,10,40,0.22));
  z-index: 100;

  /* Rise + fade in */
  animation: toastIn 240ms var(--pocket-easing, cubic-bezier(0.22, 1, 0.36, 1)) both;
}

@keyframes toastIn {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
}

.content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.message {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 15px;
  font-weight: 600;
  color: var(--pocket-ink, #2A2320);
  line-height: 1.3;
}

.secondLine {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 13px;
  font-weight: 400;
  color: rgba(42, 35, 32, 0.60);
  line-height: 1.4;
}

.action {
  flex-shrink: 0;
  height: 36px;
  padding: 0 14px;
  border-radius: 18px;
  border: none;
  background: rgba(42, 35, 32, 0.08);
  color: var(--pocket-ink, #2A2320);
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 150ms ease;
}

.action:hover         { background: rgba(42, 35, 32, 0.14); }
.action:focus-visible {
  outline: 2px solid var(--pocket-ink, #2A2320);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .root { animation: none; }
}
```

- [ ] **Step 2: Create the component**

```tsx
// components/pocket/PocketToast.tsx
'use client'

import { useEffect, useRef } from 'react'
import styles from './PocketToast.module.css'

/** How long the toast stays visible before auto-dismiss (ms). D-06 */
export const TOAST_DURATION_MS = 6_000

interface PocketToastProps {
  message:      string
  secondLine?:  string
  actionLabel?: string
  onAction?:    () => void
  onDismiss:    () => void
}

/**
 * Bottom toast. Auto-dismisses after TOAST_DURATION_MS ms.
 * Pauses the timer while the pointer is over the toast.
 * Announced via role="status" (aria-live polite).
 */
export function PocketToast({
  message,
  secondLine,
  actionLabel,
  onAction,
  onDismiss,
}: PocketToastProps) {
  const timerRef  = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pausedRef = useRef(false)
  // Keep latest onDismiss in ref to avoid stale closure
  const dismissRef = useRef(onDismiss)
  dismissRef.current = onDismiss

  function schedule() {
    timerRef.current = setTimeout(() => dismissRef.current(), TOAST_DURATION_MS)
  }

  function cancel() {
    if (timerRef.current) clearTimeout(timerRef.current)
  }

  useEffect(() => {
    schedule()
    return cancel
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      role="status"
      aria-live="polite"
      className={styles.root}
      onPointerEnter={() => { pausedRef.current = true; cancel() }}
      onPointerLeave={() => { pausedRef.current = false; schedule() }}
    >
      <div className={styles.content}>
        <span className={styles.message}>{message}</span>
        {secondLine && <span className={styles.secondLine}>{secondLine}</span>}
      </div>
      {actionLabel && onAction && (
        <button type="button" className={styles.action} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Write tests**

```tsx
// components/pocket/PocketToast.test.tsx
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { PocketToast, TOAST_DURATION_MS } from './PocketToast'

describe('PocketToast', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('renders message', () => {
    render(<PocketToast message="Spesa registrata" onDismiss={vi.fn()} />)
    expect(screen.getByText('Spesa registrata')).toBeTruthy()
  })

  it('renders secondLine when provided', () => {
    render(<PocketToast message="Spesa registrata" secondLine="€ 4,50" onDismiss={vi.fn()} />)
    expect(screen.getByText('€ 4,50')).toBeTruthy()
  })

  it('renders action button when provided', () => {
    render(<PocketToast message="Msg" actionLabel="Annulla" onAction={vi.fn()} onDismiss={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Annulla' })).toBeTruthy()
  })

  it('calls onDismiss after TOAST_DURATION_MS', () => {
    const onDismiss = vi.fn()
    render(<PocketToast message="Msg" onDismiss={onDismiss} />)
    expect(onDismiss).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(TOAST_DURATION_MS) })
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('calls onAction when action button is clicked', async () => {
    const onAction  = vi.fn()
    const onDismiss = vi.fn()
    render(<PocketToast message="Msg" actionLabel="Annulla" onAction={onAction} onDismiss={onDismiss} />)
    await userEvent.click(screen.getByRole('button', { name: 'Annulla' }))
    expect(onAction).toHaveBeenCalledOnce()
  })

  it('has role="status" for screen readers', () => {
    render(<PocketToast message="Msg" onDismiss={vi.fn()} />)
    expect(screen.getByRole('status')).toBeTruthy()
  })
})
```

- [ ] **Step 4: Run tests**

```bash
cd frontend && pnpm test --run components/pocket/PocketToast.test.tsx
```

Expected: 6 tests pass.

---

## Task 8 — `ExperienceSwitchBanner`

**Files:**
- Create: `frontend/components/pocket/ExperienceSwitchBanner.tsx`
- Create: `frontend/components/pocket/ExperienceSwitchBanner.module.css`

No dedicated tests (simple presentational; tested via PocketShell integration).

- [ ] **Step 1: Create the CSS module**

```css
/* components/pocket/ExperienceSwitchBanner.module.css */

.banner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px;
  background: rgba(42, 35, 32, 0.08);
  border-radius: 14px;
  margin: 0 calc(env(safe-area-inset-left, 0px) + var(--pocket-margin-h, 20px));

  /* Fade in only — no movement (consistent with spec: 200ms crossfade) */
  animation: bannerIn 200ms ease both;
}

@keyframes bannerIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

.icon {
  flex-shrink: 0;
  margin-top: 2px;
  color: rgba(255, 255, 255, 0.80);
}

.text {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 14px;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.86);
  line-height: 1.5;
  margin: 0;
}

@media (prefers-reduced-motion: reduce) {
  .banner { animation: none; }
}
```

- [ ] **Step 2: Create the component**

```tsx
// components/pocket/ExperienceSwitchBanner.tsx
'use client'

import styles from './ExperienceSwitchBanner.module.css'

interface ExperienceSwitchBannerProps {
  captureType: 'expense' | 'voice'
}

/**
 * Shown when the viewport expands to workspace size while a capture is active.
 * Defers the experience switch until the user completes or cancels.
 */
export function ExperienceSwitchBanner({ captureType }: ExperienceSwitchBannerProps) {
  const message =
    captureType === 'expense'
      ? 'Più spazio disponibile. Completa o annulla la spesa per aprire il Workspace.'
      : 'Più spazio disponibile. Completa o annulla il pensiero per aprire il Workspace.'

  return (
    <div role="status" className={styles.banner}>
      <svg
        className={styles.icon}
        width="16" height="16" viewBox="0 0 16 16" fill="none"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4"/>
        <path d="M8 5v3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
        <circle cx="8" cy="11" r="0.75" fill="currentColor"/>
      </svg>
      <p className={styles.text}>{message}</p>
    </div>
  )
}
```

---

## Task 9 — `/capture/expense` and `ExpenseCapture`

**Files:**
- Create: `frontend/components/pocket/ExpenseCapture.tsx`
- Create: `frontend/components/pocket/ExpenseCapture.module.css`
- Create: `frontend/components/pocket/ExpenseCapture.test.tsx`
- Create: `frontend/app/capture/expense/page.tsx`

- [ ] **Step 1: Create the CSS module**

```css
/* components/pocket/ExpenseCapture.module.css */

.root {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(
    var(--pocket-bg-angle, 165deg),
    var(--gradient-start, #1E3A8A),
    var(--gradient-end,   #6D28D9)
  );
  padding-top: env(safe-area-inset-top, 0px);
}

/* Top bar: Close + Title */
.topBar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px calc(env(safe-area-inset-right, 0px) + 20px)
           16px calc(env(safe-area-inset-left,  0px) + 8px);
}

.closeBtn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 24px;
  background: var(--pocket-glass, rgba(255,255,255,0.16));
  backdrop-filter: blur(16px);
  border: none;
  cursor: pointer;
  color: #ffffff;
  font-size: 18px;
  flex-shrink: 0;
  transition: background 150ms ease;
}

.closeBtn:hover         { background: rgba(255,255,255,0.24); }
.closeBtn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}

.screenTitle {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 17px;
  font-weight: 600;
  color: #ffffff;
  margin: 0;
}

/* Main content area: paper surface */
.content {
  flex: 1;
  margin: 0 12px 100px; /* 100px bottom clearance for pinned save button */
  padding: 24px 20px 24px;
  border-radius: 28px 28px 0 0;
  background: var(--pocket-paper, #FFFDF5);
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
}

/* Amount label */
.amountLabel {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(42, 35, 32, 0.50);
}

/* Amount display */
.amountDisplay {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: clamp(48px, 14vw, 64px);
  font-weight: 700;
  color: var(--pocket-ink, #2A2320);
  font-variant-numeric: tabular-nums;
  letter-spacing: -1px;
  line-height: 1;
  min-height: 1.2em; /* prevents layout jump when value changes */
}

@media (max-width: 379px) {
  .amountDisplay { font-size: 48px; }
}

/* Validation error */
.amountError {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 14px;
  font-weight: 500;
  color: #DC2626;
  margin: -12px 0 0;
}

/* Scan scontrino pill */
.scanPill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 16px;
  border-radius: 20px;
  background: rgba(42, 35, 32, 0.07);
  border: none;
  color: var(--pocket-ink, #2A2320);
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  align-self: flex-start;
  transition: background 150ms ease;
}

.scanPill:disabled,
.scanPill[aria-disabled="true"] {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Facoltativi */
.optionalsLabel {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(42, 35, 32, 0.50);
}

.optionals {
  border: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.optionPills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.optionPill {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 14px;
  border-radius: 18px;
  background: rgba(42, 35, 32, 0.07);
  border: none;
  color: var(--pocket-ink, #2A2320);
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 150ms ease;
}

.optionPill:disabled,
.optionPill[aria-disabled="true"] {
  opacity: 0.50;
  cursor: not-allowed;
}

.optionPill:not(:disabled):hover {
  background: rgba(42, 35, 32, 0.12);
}

.optionPill:not(:disabled):focus-visible {
  outline: 2px solid var(--pocket-ink, #2A2320);
  outline-offset: 3px;
}

/* Numeric keypad */
.keypad {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.keypadRow {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.key {
  height: 60px;
  border-radius: 16px;
  background: rgba(42, 35, 32, 0.06);
  border: none;
  color: var(--pocket-ink, #2A2320);
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 22px;
  font-weight: 500;
  cursor: pointer;
  transition: background 100ms ease, transform 100ms ease;
}

.key:active {
  background: rgba(42, 35, 32, 0.14);
  transform: scale(0.96);
}

.key:focus-visible {
  outline: 2px solid var(--pocket-ink, #2A2320);
  outline-offset: 3px;
}

/* Pinned save button */
.saveBar {
  position: fixed;
  left:  calc(env(safe-area-inset-left,  0px) + 20px);
  right: calc(env(safe-area-inset-right, 0px) + 20px);
  /* bottom is set inline via VisualViewport */
  z-index: 10;
}

.saveBtn {
  width: 100%;
  height: 56px;
  border-radius: 28px;
  border: none;
  background: var(--pocket-ink, #2A2320);
  color: var(--pocket-paper, #FFFDF5);
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 150ms ease, transform 120ms ease;
}

.saveBtn:disabled,
.saveBtn[aria-disabled="true"] {
  opacity: 0.45;
  cursor: not-allowed;
}

.saveBtn:not(:disabled):active {
  transform: scale(0.97);
  opacity: 0.90;
}

.saveBtn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .closeBtn, .scanPill, .optionPill, .key, .saveBtn {
    transition: none;
  }
  .key:active, .saveBtn:not(:disabled):active {
    transform: none;
  }
}
```

- [ ] **Step 2: Create `ExpenseCapture`**

```tsx
// components/pocket/ExpenseCapture.tsx
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { usePocketCapture } from '@/lib/pocket-capture-context'
import { useExperienceMode } from '@/lib/hooks/use-experience-mode'
import { ExperienceSwitchBanner } from './ExperienceSwitchBanner'
import { PocketToast } from './PocketToast'
import styles from './ExpenseCapture.module.css'

// ── Amount formatting ─────────────────────────────────────────────────────────

/**
 * Formats a cents integer (e.g. 450) as Italian currency "€ 4,50".
 * Returns "€ 0,00" for 0 or null input.
 */
function formatCents(cents: number): string {
  return (cents / 100).toLocaleString('it-IT', {
    style:                 'currency',
    currency:              'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

// ── Component ─────────────────────────────────────────────────────────────────

type ToastState = { message: string; secondLine?: string } | null

export function ExpenseCapture() {
  const router = useRouter()
  const mode   = useExperienceMode()

  // Amount stored as a string of digit characters representing cents
  // e.g. "450" = € 4,50. Max 7 digits = € 99.999,99.
  const [digitStr,       setDigitStr]       = useState('')
  const [toast,          setToast]          = useState<ToastState>(null)
  const [saveAttempted,  setSaveAttempted]  = useState(false)
  // VisualViewport: keyboard height offset for pinned save button
  const [saveBtnBottom,  setSaveBtnBottom]  = useState(0)

  // Signal active capture to ExperienceResolver
  const { beginCapture } = usePocketCapture()
  const endCaptureRef    = useRef<(() => void) | null>(null)

  useEffect(() => {
    endCaptureRef.current = beginCapture()
    return () => { endCaptureRef.current?.() }
  }, [beginCapture])

  // VisualViewport API: pin save button just above the keyboard
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null
    if (!vv) return

    function update() {
      const keyboardTop  = (vv?.height ?? window.innerHeight) + (vv?.offsetTop ?? 0)
      const offset       = Math.max(0, window.innerHeight - keyboardTop)
      setSaveBtnBottom(offset)
    }

    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    update()
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])

  const cents      = parseInt(digitStr || '0', 10)
  const hasAmount  = cents > 0
  const displayAmt = formatCents(cents)

  function handleDigit(d: string) {
    setDigitStr(prev => prev.length >= 7 ? prev : prev + d)
    setSaveAttempted(false)
  }

  function handleDelete() {
    setDigitStr(prev => prev.slice(0, -1))
    setSaveAttempted(false)
  }

  function handleClose() {
    endCaptureRef.current?.()
    router.back()
  }

  function handleSave() {
    if (!hasAmount) {
      setSaveAttempted(true)
      return
    }
    // TODO: wire to BudgetRepository.addEntry({ amountCents: cents, ... }) when implemented.
    // Phase 1 placeholder: show informational toast and release capture lock.
    endCaptureRef.current?.()
    setToast({
      message:    'Funzione in arrivo',
      secondLine: 'Il budget sarà disponibile a breve.',
    })
  }

  // Show switch banner when viewport expanded during active capture
  const showSwitchBanner = mode !== null && mode !== 'pocket'

  const saveBtnBottomStyle =
    `max(calc(env(safe-area-inset-bottom, 0px) + 16px), ${saveBtnBottom + 16}px)`

  return (
    <div className={styles.root}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={handleClose}
          aria-label="Chiudi"
        >
          ✕
        </button>
        <h1 className={styles.screenTitle}>Nuova spesa</h1>
      </div>

      {showSwitchBanner && <ExperienceSwitchBanner captureType="expense" />}

      {/* Paper content area */}
      <div className={styles.content}>
        {/* Amount */}
        <label className={styles.amountLabel} htmlFor="amount-display">
          Importo
        </label>
        <div
          id="amount-display"
          role="text"
          aria-live="polite"
          aria-atomic="true"
          aria-label={`Importo: ${displayAmt}`}
          className={styles.amountDisplay}
          data-testid="amount-display"
        >
          {displayAmt}
        </div>

        {saveAttempted && !hasAmount && (
          <p role="alert" className={styles.amountError} data-testid="amount-error">
            Scrivi un importo maggiore di zero.
          </p>
        )}

        {/*
         * Scan receipt pill — placeholder for Phase 2 camera integration.
         * TODO: implement camera capture (getUserMedia or input[capture]) in Phase 2.
         */}
        <button
          type="button"
          className={styles.scanPill}
          disabled
          aria-disabled="true"
          title="Funzione in arrivo"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.3"/>
            <rect x="10" y="2" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.3"/>
            <rect x="2" y="10" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M10 12.5h3M11.5 10v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          Scansiona scontrino
        </button>

        {/* Optional fields */}
        <fieldset className={styles.optionals}>
          <legend className={styles.optionalsLabel}>Facoltativi</legend>
          <div className={styles.optionPills}>
            <span className={styles.optionPill}>
              {new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}
            </span>
            {/* TODO: open date-picker bottom sheet (Phase 2) */}
            <button type="button" className={styles.optionPill} disabled aria-disabled="true">
              Categoria
            </button>
            <button type="button" className={styles.optionPill} disabled aria-disabled="true">
              Pagamento
            </button>
            <button type="button" className={styles.optionPill} disabled aria-disabled="true">
              Nota
            </button>
          </div>
        </fieldset>

        {/* Custom numeric keypad */}
        <div
          className={styles.keypad}
          role="group"
          aria-label="Tastiera importo"
        >
          {[
            ['1','2','3'],
            ['4','5','6'],
            ['7','8','9'],
            [',','0','⌫'],
          ].map((row, ri) => (
            <div key={ri} className={styles.keypadRow}>
              {row.map(key => {
                if (key === ',') {
                  return (
                    <button key="comma" type="button" className={styles.key} onClick={() => {}}>
                      ,
                    </button>
                  )
                }
                if (key === '⌫') {
                  return (
                    <button
                      key="del" type="button" className={styles.key}
                      onClick={handleDelete} aria-label="Cancella cifra"
                    >
                      ⌫
                    </button>
                  )
                }
                return (
                  <button
                    key={key} type="button" className={styles.key}
                    onClick={() => handleDigit(key)}
                    aria-label={`Cifra ${key}`}
                  >
                    {key}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Pinned save button */}
      <div
        className={styles.saveBar}
        style={{ bottom: saveBtnBottomStyle }}
      >
        <button
          type="button"
          className={styles.saveBtn}
          onClick={handleSave}
          disabled={!hasAmount && saveAttempted}
          aria-disabled={saveAttempted && !hasAmount}
          data-testid="save-btn"
        >
          {hasAmount ? `Salva · ${displayAmt}` : 'Salva'}
        </button>
      </div>

      {toast && (
        <PocketToast
          message={toast.message}
          secondLine={toast.secondLine}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 3: Create the page route**

```tsx
// app/capture/expense/page.tsx
import type { Metadata } from 'next'
import { ExpenseCapture } from '@/components/pocket/ExpenseCapture'

export const metadata: Metadata = { title: 'Nuova spesa · Æra' }

export default function ExpenseCapturePage() {
  return <ExpenseCapture />
}
```

- [ ] **Step 4: Write tests**

```tsx
// components/pocket/ExpenseCapture.test.tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { ExpenseCapture } from './ExpenseCapture'

// Mock dependencies
vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn() }) }))
vi.mock('@/lib/hooks/use-experience-mode', () => ({
  useExperienceMode: () => 'pocket',
}))
vi.mock('@/lib/pocket-capture-context', () => ({
  usePocketCapture: () => ({ beginCapture: () => () => {}, isCaptureActive: false }),
}))

describe('ExpenseCapture', () => {
  beforeEach(() => {
    // VisualViewport not available in jsdom — mock it
    Object.defineProperty(window, 'visualViewport', {
      writable:     true,
      configurable: true,
      value: {
        height:    window.innerHeight,
        offsetTop: 0,
        addEventListener:    vi.fn(),
        removeEventListener: vi.fn(),
      },
    })
  })

  afterEach(() => vi.clearAllMocks())

  it('renders initial amount as "€ 0,00"', () => {
    render(<ExpenseCapture />)
    expect(screen.getByTestId('amount-display').textContent).toContain('0,00')
  })

  it('shows error when save attempted with zero amount', async () => {
    render(<ExpenseCapture />)
    await userEvent.click(screen.getByTestId('save-btn'))
    expect(screen.getByTestId('amount-error')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('importo maggiore di zero')
  })

  it('updates amount display when digits are pressed', async () => {
    render(<ExpenseCapture />)
    await userEvent.click(screen.getByRole('button', { name: 'Cifra 4' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cifra 5' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cifra 0' }))
    // 450 cents = € 4,50
    expect(screen.getByTestId('amount-display').textContent).toContain('4,50')
  })

  it('delete removes last digit', async () => {
    render(<ExpenseCapture />)
    await userEvent.click(screen.getByRole('button', { name: 'Cifra 4' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancella cifra' }))
    expect(screen.getByTestId('amount-display').textContent).toContain('0,00')
  })

  it('save button label shows amount when amount > 0', async () => {
    render(<ExpenseCapture />)
    await userEvent.click(screen.getByRole('button', { name: 'Cifra 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cifra 0' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cifra 0' }))
    expect(screen.getByTestId('save-btn').textContent).toContain('1,00')
  })

  it('renders screen title "Nuova spesa"', () => {
    render(<ExpenseCapture />)
    expect(screen.getByRole('heading', { name: 'Nuova spesa' })).toBeTruthy()
  })

  it('renders disabled "Scansiona scontrino" button', () => {
    render(<ExpenseCapture />)
    const btn = screen.getByRole('button', { name: /Scansiona scontrino/i })
    expect(btn).toBeTruthy()
    expect(btn).toBeDisabled()
  })
})
```

- [ ] **Step 5: Run tests**

```bash
cd frontend && pnpm test --run components/pocket/ExpenseCapture.test.tsx
```

Expected: 7 tests pass.

---

## Task 10 — `/capture/voice` and `VoiceCapture`

**Files:**
- Create: `frontend/components/pocket/VoiceCapture.tsx`
- Create: `frontend/components/pocket/VoiceCapture.module.css`
- Create: `frontend/components/pocket/VoiceCapture.test.tsx`
- Create: `frontend/app/capture/voice/page.tsx`

Phase 1 goes **directly** to the text-fallback screen (B6) since no transcription engine is configured (D-03). The mic-first screen (B1) is preserved as a prop-driven variant for Phase 2.

- [ ] **Step 1: Create the CSS module**

```css
/* components/pocket/VoiceCapture.module.css */

.root {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(
    var(--pocket-bg-angle, 165deg),
    var(--gradient-start, #1E3A8A),
    var(--gradient-end,   #6D28D9)
  );
  padding-top: env(safe-area-inset-top, 0px);
}

/* Top bar */
.topBar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px calc(env(safe-area-inset-right, 0px) + 20px)
           16px calc(env(safe-area-inset-left,  0px) + 8px);
}

.closeBtn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 24px;
  background: var(--pocket-glass, rgba(255,255,255,0.16));
  backdrop-filter: blur(16px);
  border: none;
  cursor: pointer;
  color: #ffffff;
  font-size: 18px;
  flex-shrink: 0;
  transition: background 150ms ease;
}

.closeBtn:hover         { background: rgba(255,255,255,0.24); }
.closeBtn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}

.screenTitle {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 17px;
  font-weight: 600;
  color: #ffffff;
  margin: 0;
}

/* Paper content area */
.content {
  flex: 1;
  margin: 0 12px;
  padding: 24px 20px 100px;
  border-radius: 28px 28px 0 0;
  background: var(--pocket-paper, #FFFDF5);
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.textareaLabel {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(42, 35, 32, 0.50);
}

.textarea {
  flex: 1;
  min-height: 160px;
  padding: 16px;
  border-radius: 20px;
  border: 1.5px solid rgba(42, 35, 32, 0.12);
  background: rgba(42, 35, 32, 0.03);
  color: var(--pocket-ink, #2A2320);
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 17px;
  font-weight: 400;
  line-height: 1.6;
  resize: none;
  transition: border-color 150ms ease;
  /* 16px prevents iOS zoom */
}

.textarea:focus {
  outline: none;
  border-color: var(--pocket-ink, #2A2320);
}

.textareaNote {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 13px;
  font-weight: 400;
  color: rgba(42, 35, 32, 0.50);
  line-height: 1.5;
  margin: 0;
}

/* Saving / error states */
.savingNote {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 14px;
  font-weight: 500;
  color: rgba(42, 35, 32, 0.70);
}

.errorNote {
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 14px;
  font-weight: 500;
  color: #DC2626;
}

/* Save button row */
.actions {
  position: fixed;
  left:   calc(env(safe-area-inset-left,   0px) + 20px);
  right:  calc(env(safe-area-inset-right,  0px) + 20px);
  bottom: calc(env(safe-area-inset-bottom, 0px) + 16px);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.saveBtn {
  width: 100%;
  height: 56px;
  border-radius: 28px;
  border: none;
  background: var(--pocket-ink, #2A2320);
  color: var(--pocket-paper, #FFFDF5);
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 17px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 150ms ease, transform 120ms ease;
}

.saveBtn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.saveBtn:not(:disabled):active {
  transform: scale(0.97);
  opacity: 0.88;
}

.saveBtn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .closeBtn, .textarea, .saveBtn { transition: none; }
  .saveBtn:not(:disabled):active { transform: none; }
}
```

- [ ] **Step 2: Create `VoiceCapture`**

```tsx
// components/pocket/VoiceCapture.tsx
'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { usePocketCapture } from '@/lib/pocket-capture-context'
import { useVaultContext } from '@/lib/vault/vault-context'
import { useExperienceMode } from '@/lib/hooks/use-experience-mode'
import { getInboxRepository } from '@/lib/inbox/inbox-repository'
import { ExperienceSwitchBanner } from './ExperienceSwitchBanner'
import { PocketToast } from './PocketToast'
import styles from './VoiceCapture.module.css'

// D-03: No transcription engine available in Phase 1 — text fallback always used.
// TODO: Introduce a TranscriptionEngine interface and engine registry when
//       Web Speech API or an alternative is integrated in a later phase.

type SaveState = 'idle' | 'saving' | 'done' | 'error'

export function VoiceCapture() {
  const router  = useRouter()
  const mode    = useExperienceMode()
  const { state: vaultState } = useVaultContext()

  const [text,      setText]      = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [errorMsg,  setErrorMsg]  = useState<string | null>(null)
  const [showToast, setShowToast] = useState(false)

  const { beginCapture } = usePocketCapture()
  const endCaptureRef    = useRef<(() => void) | null>(null)
  const textareaRef      = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    endCaptureRef.current = beginCapture()
    // Focus the textarea immediately (B6 screen is text-first)
    textareaRef.current?.focus()
    return () => { endCaptureRef.current?.() }
  }, [beginCapture])

  async function handleSave() {
    const trimmed = text.trim()
    if (!trimmed) return

    // Security: never write to unencrypted fallback storage
    if (vaultState.status !== 'unlocked') {
      setErrorMsg('Æra si è bloccata. Ricarica e riprova.')
      return
    }

    setSaveState('saving')
    setErrorMsg(null)

    try {
      const repo = getInboxRepository()
      repo.capture(trimmed, 'pocket-voice')
      setSaveState('done')
      setShowToast(true)
      endCaptureRef.current?.()
    } catch {
      setSaveState('error')
      setErrorMsg('Salvataggio non riuscito. La nota è ancora qui: riprova tra un momento.')
    }
  }

  function handleClose() {
    endCaptureRef.current?.()
    router.back()
  }

  const isSaving        = saveState === 'saving'
  const hasText         = text.trim().length > 0
  const saveDisabled    = !hasText || isSaving
  const showSwitchBanner = mode !== null && mode !== 'pocket'

  return (
    <div className={styles.root}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={handleClose}
          aria-label="Chiudi"
        >
          ✕
        </button>
        <h1 className={styles.screenTitle}>Cattura un pensiero</h1>
      </div>

      {showSwitchBanner && <ExperienceSwitchBanner captureType="voice" />}

      {/* Paper content area */}
      <div className={styles.content}>
        <label
          className={styles.textareaLabel}
          htmlFor="voice-fallback-textarea"
        >
          Scrivi il tuo pensiero
        </label>

        <textarea
          id="voice-fallback-textarea"
          ref={textareaRef}
          className={styles.textarea}
          value={text}
          onChange={e => { setText(e.target.value); setErrorMsg(null) }}
          placeholder="Scrivi qui…"
          aria-label="Testo del pensiero"
          disabled={isSaving || saveState === 'done'}
          data-testid="voice-textarea"
        />

        {/* Note: not saved until confirmed */}
        {saveState === 'idle' && (
          <p className={styles.textareaNote}>
            Tocca il testo per correggerlo. Non è ancora salvato: lo sarà quando tocchi
            «Salva nella Inbox». L'audio viene eliminato dopo il salvataggio.
          </p>
        )}

        {isSaving && (
          <p className={styles.savingNote} role="status">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M8 5v3l2 1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Sto salvando nella Inbox… Non chiudere Æra finché non è salvata.
          </p>
        )}

        {errorMsg && (
          <p className={styles.errorNote} role="alert" data-testid="voice-error">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Pinned save button */}
      {saveState !== 'done' && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.saveBtn}
            onClick={handleSave}
            disabled={saveDisabled}
            aria-disabled={saveDisabled}
            data-testid="voice-save-btn"
          >
            {isSaving ? 'Sto salvando…' : 'Salva nella Inbox'}
          </button>
        </div>
      )}

      {/* Success toast — B5 */}
      {showToast && (
        <PocketToast
          message="Salvata nella tua Inbox."
          secondLine="La ritrovi in Æra Workspace, in Inbox."
          onDismiss={() => { setShowToast(false); router.back() }}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 3: Create the page route**

```tsx
// app/capture/voice/page.tsx
import type { Metadata } from 'next'
import { VoiceCapture } from '@/components/pocket/VoiceCapture'

export const metadata: Metadata = { title: 'Cattura un pensiero · Æra' }

export default function VoiceCapturePage() {
  return <VoiceCapture />
}
```

- [ ] **Step 4: Write tests**

```tsx
// components/pocket/VoiceCapture.test.tsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, afterEach } from 'vitest'
import { VoiceCapture } from './VoiceCapture'

const mockCapture = vi.fn()

vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn() }) }))
vi.mock('@/lib/hooks/use-experience-mode', () => ({
  useExperienceMode: () => 'pocket',
}))
vi.mock('@/lib/pocket-capture-context', () => ({
  usePocketCapture: () => ({ beginCapture: () => () => {}, isCaptureActive: false }),
}))
vi.mock('@/lib/vault/vault-context', () => ({
  useVaultContext: () => ({
    state: { status: 'unlocked', adapter: {} },
    lock: vi.fn(), logout: vi.fn(), setup: vi.fn(), unlock: vi.fn(), recover: vi.fn(),
  }),
}))
vi.mock('@/lib/inbox/inbox-repository', () => ({
  getInboxRepository: () => ({ capture: mockCapture }),
}))

afterEach(() => vi.clearAllMocks())

describe('VoiceCapture', () => {
  it('renders textarea and save button', () => {
    render(<VoiceCapture />)
    expect(screen.getByTestId('voice-textarea')).toBeTruthy()
    expect(screen.getByTestId('voice-save-btn')).toBeTruthy()
  })

  it('save button is disabled when textarea is empty', () => {
    render(<VoiceCapture />)
    expect(screen.getByTestId('voice-save-btn')).toBeDisabled()
  })

  it('save button enabled when text is entered', async () => {
    render(<VoiceCapture />)
    await userEvent.type(screen.getByTestId('voice-textarea'), 'Ricordare il dentista')
    expect(screen.getByTestId('voice-save-btn')).not.toBeDisabled()
  })

  it('calls InboxRepository.capture with pocket-voice source', async () => {
    render(<VoiceCapture />)
    await userEvent.type(screen.getByTestId('voice-textarea'), 'Test note')
    await userEvent.click(screen.getByTestId('voice-save-btn'))
    await waitFor(() => {
      expect(mockCapture).toHaveBeenCalledWith('Test note', 'pocket-voice')
    })
  })

  it('shows success toast after save', async () => {
    render(<VoiceCapture />)
    await userEvent.type(screen.getByTestId('voice-textarea'), 'Pensiero')
    await userEvent.click(screen.getByTestId('voice-save-btn'))
    await waitFor(() => {
      expect(screen.getByRole('status')).toBeTruthy()
      expect(screen.getByText(/Salvata nella tua Inbox/i)).toBeTruthy()
    })
  })

  it('shows error when vault is locked during save', async () => {
    // Override vault mock to return locked state
    const { useVaultContext } = await import('@/lib/vault/vault-context')
    vi.mocked(useVaultContext).mockReturnValue({
      state: { status: 'locked', pinLength: 6 },
      lock: vi.fn(), logout: vi.fn(), setup: vi.fn(), unlock: vi.fn(), recover: vi.fn(),
    })

    render(<VoiceCapture />)
    await userEvent.type(screen.getByTestId('voice-textarea'), 'Testo')
    await userEvent.click(screen.getByTestId('voice-save-btn'))
    await waitFor(() => {
      expect(screen.getByTestId('voice-error')).toBeTruthy()
    })
  })

  it('does not call capture when vault is locked', async () => {
    const { useVaultContext } = await import('@/lib/vault/vault-context')
    vi.mocked(useVaultContext).mockReturnValue({
      state: { status: 'locked', pinLength: 6 },
      lock: vi.fn(), logout: vi.fn(), setup: vi.fn(), unlock: vi.fn(), recover: vi.fn(),
    })

    render(<VoiceCapture />)
    await userEvent.type(screen.getByTestId('voice-textarea'), 'Testo')
    await userEvent.click(screen.getByTestId('voice-save-btn'))
    await waitFor(() => { expect(mockCapture).not.toHaveBeenCalled() })
  })
})
```

- [ ] **Step 5: Run tests**

```bash
cd frontend && pnpm test --run components/pocket/VoiceCapture.test.tsx
```

Expected: 6 tests pass.

---

## Task 11 — Modify `app/page.tsx` and `app/providers.tsx`

**Files:**
- Modify: `frontend/app/page.tsx`
- Modify: `frontend/app/providers.tsx`

- [ ] **Step 1: Update `app/page.tsx`**

Replace entire file:

```tsx
// app/page.tsx
import { ExperienceResolver } from '@/components/ExperienceResolver'
import type { AppView }       from '@/components/AppShell'

interface Props {
  searchParams: Promise<{ view?: string }>
}

export default async function Home({ searchParams }: Props) {
  const params                   = await searchParams
  const workspaceInitialView: AppView =
    params.view === 'menu' ? 'MENU_OPEN' : 'MENU_CLOSED'
  return <ExperienceResolver workspaceInitialView={workspaceInitialView} />
}
```

- [ ] **Step 2: Update `app/providers.tsx`**

Replace entire file:

```tsx
// app/providers.tsx
'use client'

import { SessionProvider }         from 'next-auth/react'
import { VaultProvider, AppGate }  from '@/lib/vault/vault-context'
import { PreferencesProvider }     from '@/lib/PreferencesContext'
import { PocketCaptureProvider }   from '@/lib/pocket-capture-context'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <VaultProvider>
        <AppGate>
          <PreferencesProvider>
            <PocketCaptureProvider>
              {children}
            </PocketCaptureProvider>
          </PreferencesProvider>
        </AppGate>
      </VaultProvider>
    </SessionProvider>
  )
}
```

- [ ] **Step 3: Verify typecheck**

```bash
cd frontend && pnpm typecheck 2>&1 | tail -20
```

Expected: no errors.

---

## Task 12 — Apply `WorkspaceOnly` to workspace pages

**Files:**
- Modify: `frontend/app/today/page.tsx`
- Modify: `frontend/app/calendar/page.tsx`
- Modify: `frontend/app/board/page.tsx`
- Modify: `frontend/app/board/[id]/page.tsx`
- Modify: `frontend/app/inbox/page.tsx`
- Modify: `frontend/app/notebook/page.tsx`
- Modify: `frontend/app/exercises/page.tsx`

- [ ] **Step 1: Update `app/today/page.tsx`**

```tsx
// app/today/page.tsx
import type { Metadata } from 'next'
import { SECTIONS }      from '@/lib/sections'
import { WorkspaceOnly } from '@/components/WorkspaceOnly'
import { TodayView }     from '@/components/today/TodayView'

const section = SECTIONS.find(s => s.id === 'today')!
export const metadata: Metadata = { title: section.title }

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ calendarDate?: string }>
}) {
  const params = await searchParams
  return (
    <WorkspaceOnly>
      <TodayView initialCalendarDate={params.calendarDate} />
    </WorkspaceOnly>
  )
}
```

- [ ] **Step 2: Update `app/calendar/page.tsx`**

```tsx
// app/calendar/page.tsx
import type { Metadata }   from 'next'
import { WorkspaceOnly }   from '@/components/WorkspaceOnly'
import { CalendarView }    from '@/components/CalendarView'

export const metadata: Metadata = { title: 'Calendario' }

export default function CalendarPage() {
  return (
    <WorkspaceOnly>
      <CalendarView />
    </WorkspaceOnly>
  )
}
```

- [ ] **Step 3: Update `app/board/page.tsx`**

```tsx
// app/board/page.tsx
import type { Metadata } from 'next'
import { WorkspaceOnly } from '@/components/WorkspaceOnly'
import { NoteBoard }     from '@/components/board/NoteBoard'

export const metadata: Metadata = { title: 'Lavagna' }

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ dueDate?: string }>
}) {
  const params = await searchParams
  return (
    <WorkspaceOnly>
      <NoteBoard initialDueDate={params.dueDate} />
    </WorkspaceOnly>
  )
}
```

- [ ] **Step 4: Update `app/board/[id]/page.tsx`**

Read the current file first to get the existing JSX, then wrap the top-level component in `<WorkspaceOnly>`. The pattern is the same as the other pages.

```tsx
// app/board/[id]/page.tsx  (replace existing top-level return)
// 1. Add import: import { WorkspaceOnly } from '@/components/WorkspaceOnly'
// 2. Wrap the existing component:
//    return <WorkspaceOnly><ExistingComponent {...props} /></WorkspaceOnly>
```

(Read the file, identify the default-exported component, wrap the return in `<WorkspaceOnly>`)

- [ ] **Step 5: Update `app/inbox/page.tsx`**

```tsx
// app/inbox/page.tsx
import type { Metadata }     from 'next'
import { SECTIONS }          from '@/lib/sections'
import { WorkspaceOnly }     from '@/components/WorkspaceOnly'
import { SectionPlaceholder } from '@/components/SectionPlaceholder'

const section = SECTIONS.find(s => s.id === 'inbox')!
export const metadata: Metadata = { title: section.title }

export default function InboxPage() {
  return (
    <WorkspaceOnly>
      <SectionPlaceholder label={section.label} />
    </WorkspaceOnly>
  )
}
```

- [ ] **Step 6: Update `app/notebook/page.tsx` and `app/exercises/page.tsx`**

Apply the same pattern as `inbox/page.tsx`, substituting the `'notebook'` and `'exercises'` section ids.

- [ ] **Step 7: Verify typecheck and tests**

```bash
cd frontend && pnpm typecheck 2>&1 | tail -10
cd frontend && pnpm test --run 2>&1 | tail -20
```

Expected: no type errors, no test regressions.

---

## Task 13 — callbackUrl in AppGate and unlock page

**Files:**
- Modify: `frontend/lib/vault/vault-context.tsx` (line 135)
- Modify: `frontend/app/unlock/page.tsx` (lines 202–334)

- [ ] **Step 1: Update AppGate to pass `?next=` to unlock**

In `vault-context.tsx`, find the line:
```typescript
else if (vaultState.status === 'locked')   router.replace('/unlock')
```
Replace with:
```typescript
else if (vaultState.status === 'locked') {
  const encoded = encodeURIComponent(pathname)
  router.replace(`/unlock?next=${encoded}`)
}
```

- [ ] **Step 2: Add `isValidNext` helper and `Suspense` wrap to `unlock/page.tsx`**

The file currently exports `default function UnlockPage()` at line 202. Make these changes:

**a) Add imports** at the top of the file (after existing imports):
```typescript
import { Suspense }         from 'react'
import { useSearchParams }  from 'next/navigation'
```

**b) Add the validator function** before `UnlockPage`:
```typescript
/**
 * Validates the ?next= param to prevent open redirects.
 * Only accepts relative paths that do not loop back to auth/vault pages.
 */
function isValidNext(next: string | null): next is string {
  if (!next) return false
  if (!next.startsWith('/') || next.startsWith('//')) return false
  if (next.includes('://')) return false
  const loopPaths = ['/login', '/setup', '/unlock']
  return !loopPaths.some(p => next.startsWith(p))
}
```

**c) Rename `UnlockPage` → `UnlockPageInner`** and add `useSearchParams`:
```typescript
// Add at the top of UnlockPageInner:
const searchParams = useSearchParams()
```

**d) Replace both `router.replace('/?view=menu')` calls** (lines 233 and 329) with:
```typescript
const destination = isValidNext(searchParams.get('next'))
  ? (searchParams.get('next') as string)
  : '/?view=menu'
router.replace(destination)
```

**e) Add new default export** at the bottom of the file:
```typescript
// Wrap in Suspense because useSearchParams() requires it in Next.js 15
export default function UnlockPage() {
  return (
    <Suspense>
      <UnlockPageInner />
    </Suspense>
  )
}
```

- [ ] **Step 3: Verify typecheck**

```bash
cd frontend && pnpm typecheck 2>&1 | tail -10
```

Expected: no errors.

- [ ] **Step 4: Verify existing unlock tests still pass**

```bash
cd frontend && pnpm test --run app/unlock 2>&1
```

Expected: all existing unlock tests pass.

---

## Task 14 — Run full test suite and typecheck

- [ ] **Step 1: Run all tests**

```bash
cd frontend && pnpm test --run 2>&1
```

Expected output format:
```
Test Files  N passed (N)
Tests       N passed (N)
```

If any test fails, check whether it is a pre-existing failure (compare with `git stash && pnpm test --run && git stash pop` to baseline).

- [ ] **Step 2: Run typecheck**

```bash
cd frontend && pnpm typecheck 2>&1
```

Expected: no errors.

- [ ] **Step 3: Document any pre-existing failures**

If tests fail that existed before this change:
- Note them with `[PRE-EXISTING]` in the final report.
- Do NOT fix unrelated failures in this PR.

---

## Self-review checklist

### Spec coverage

| Requirement | Task |
|---|---|
| Pocket at < 768px, Workspace at ≥ 768px | Task 2 |
| Landscape-phone rule (D-01) | Task 2 `resolveMode` |
| Null during SSR, no hydration mismatch | Task 5 (ExperienceResolver returns gradient) |
| PocketShell with logo, Blocca, two action cards | Task 6 |
| `/capture/expense` navigable with correct UI | Task 9 |
| `/capture/voice` saves to InboxRepository | Task 10 |
| VoiceCapture checks vault state before save | Task 10 |
| ExperienceSwitchBanner defers mode switch | Tasks 8, 9, 10 |
| WorkspaceOnly on all workspace pages | Task 12 |
| callbackUrl in AppGate + unlock redirect | Task 13 |
| PocketCaptureProvider in providers.tsx | Task 11 |
| PocketToast auto-dismisses after 6s | Task 7 |
| `prefers-reduced-motion` in all CSS modules | ✓ (each module has the block) |
| Touch targets ≥ 48px on interactive elements | ✓ (all primary buttons 56px, icons 48px) |
| Italian UI copy | ✓ (all user-visible strings are Italian) |
| No new external dependencies | ✓ |
| Vault never bypassed in capture routes | ✓ (AppGate + VoiceCapture runtime check) |
| `getStorageAdapter()` fallback risk documented | ✓ (comment in VoiceCapture + plan Security section) |

### Decisions handled

| Decision | Handled |
|---|---|
| D-01 landscape phone | `resolveMode` width 768-930 AND height < 500 |
| D-02 Annulla toast | Dismisses toast only (no BudgetRepository) |
| D-03 voice engine | Text fallback always (TODO comment in VoiceCapture) |
| D-04 max duration | TODO comment (no audio yet) |
| D-05 duplicate receipt | N/A (receipt scanning not in scope) |
| D-06 toast duration | `TOAST_DURATION_MS = 6_000` exported constant |

### Type consistency

- `ExperienceMode` exported from `use-experience-mode.ts`, imported in `ExperienceResolver`, `WorkspaceOnly`, capture components
- `PocketCaptureContextValue.beginCapture` returns `() => void` throughout
- `AppView` from `AppShell.tsx` imported in `ExperienceResolver`
- `InboxRepository.capture(text: string, source: string)` matches call site in `VoiceCapture`

---

## Final report template

After implementation, fill in this template:

```markdown
## Æra Pocket Phase 1 — Implementation Report

### Architecture summary
[Describe what was built]

### Files created
[List with one-line description each]

### Files modified
[List with reason for each change]

### Deviations from plan
[Any differences from the plan above, with justification]

### Test results
[Output of pnpm test --run]

### Typecheck result
[Output of pnpm typecheck]

### Pre-existing failures
[Any failing tests that existed before this change]

### Residual risks
- getStorageAdapter() fallback: [describe mitigation]
- callbackUrl: [describe validation approach]
- VoiceCapture vault check: [describe]

### Decisions deferred to Phase 2
[List of TODO items introduced]

### Manual verification checklist
- [ ] 390px viewport shows PocketShell with two action cards
- [ ] 820px viewport shows Workspace (AppShell with radial menu)
- [ ] 1024px viewport shows Workspace
- [ ] /capture/expense opens amount entry screen
- [ ] Typing digits updates the displayed amount
- [ ] Save with zero amount shows validation message
- [ ] /capture/voice opens text input
- [ ] Typing and saving routes item to Inbox (/inbox on Workspace)
- [ ] /calendar on 390px shows WorkspaceOnly notice with link to /
- [ ] /today on 390px shows WorkspaceOnly notice
- [ ] Resizing window from 390px to 1200px switches to Workspace at /
- [ ] Auth routes (/login, /unlock, /settings) work on all viewport sizes
- [ ] Navigating to /capture/expense with vault locked → /unlock → back to /capture/expense
- [ ] "Blocca ora" in PocketShell locks the app and redirects to /unlock
```
