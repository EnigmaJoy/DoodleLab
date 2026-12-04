// components/pocket/PocketToast.test.tsx
import { render, screen, act, fireEvent } from '@testing-library/react'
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

  it('calls onAction when action button is clicked', () => {
    const onAction  = vi.fn()
    const onDismiss = vi.fn()
    render(<PocketToast message="Msg" actionLabel="Annulla" onAction={onAction} onDismiss={onDismiss} />)
    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))
    expect(onAction).toHaveBeenCalledOnce()
  })

  it('has role="status" for screen readers', () => {
    render(<PocketToast message="Msg" onDismiss={vi.fn()} />)
    expect(screen.getByRole('status')).toBeTruthy()
  })
})
