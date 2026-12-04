// lib/hooks/use-experience-mode.test.ts
import { renderHook } from '@testing-library/react'
import { vi, describe, it, expect, afterEach } from 'vitest'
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

function makeResizeObserverClass(observeFn = vi.fn(), disconnectFn = vi.fn()) {
  return vi.fn().mockImplementation(function (this: object) {
    Object.assign(this, { observe: observeFn, disconnect: disconnectFn })
  })
}

function mockViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth',  { writable: true, configurable: true, value: width })
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height })

  const makeMediaQueryList = (matches: boolean) => ({
    matches,
    addEventListener:    vi.fn(),
    removeEventListener: vi.fn(),
  })

  // jsdom does not implement matchMedia — define it so vi.spyOn can wrap it
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: function matchMedia() { return { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() } },
    })
  }

  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
    if (query === '(max-width: 767px)')  return makeMediaQueryList(width < 768)  as unknown as MediaQueryList
    if (query === '(min-width: 1024px)') return makeMediaQueryList(width >= 1024) as unknown as MediaQueryList
    return makeMediaQueryList(false) as unknown as MediaQueryList
  })

  global.ResizeObserver = makeResizeObserverClass() as unknown as typeof ResizeObserver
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
    global.ResizeObserver = makeResizeObserverClass() as unknown as typeof ResizeObserver

    renderHook(() => useExperienceMode())
    // Two matchMedia calls (pocket + workspace) each register one listener
    expect(addSpy).toHaveBeenCalledTimes(2)
  })

  it('cleans up listeners and ResizeObserver on unmount', () => {
    mockViewport(390, 844)
    const removeSpy     = vi.fn()
    const disconnectSpy = vi.fn()

    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches:             true,
      addEventListener:    vi.fn(),
      removeEventListener: removeSpy,
    } as unknown as MediaQueryList)
    global.ResizeObserver = makeResizeObserverClass(vi.fn(), disconnectSpy) as unknown as typeof ResizeObserver

    const { unmount } = renderHook(() => useExperienceMode())
    unmount()
    expect(removeSpy).toHaveBeenCalledTimes(2)
    expect(disconnectSpy).toHaveBeenCalledTimes(1)
  })
})
