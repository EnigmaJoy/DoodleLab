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
