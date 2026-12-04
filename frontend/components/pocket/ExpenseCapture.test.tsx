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
