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
