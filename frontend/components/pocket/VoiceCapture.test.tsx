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
  useVaultContext: vi.fn(() => ({
    state: { status: 'unlocked', adapter: {} },
    lock: vi.fn(), logout: vi.fn(), setup: vi.fn(), unlock: vi.fn(), recover: vi.fn(),
  })),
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
      expect(screen.getByText(/Salvata nella tua Inbox/i)).toBeTruthy()
    })
  })

  it('shows error when vault is locked during save', async () => {
    const { useVaultContext } = await import('@/lib/vault/vault-context')
    const lockedReturn = {
      state: { status: 'locked', pinLength: 6 },
      lock: vi.fn(), logout: vi.fn(), setup: vi.fn(), unlock: vi.fn(), recover: vi.fn(),
    }
    vi.mocked(useVaultContext).mockImplementation(() => lockedReturn as any)

    render(<VoiceCapture />)
    await userEvent.type(screen.getByTestId('voice-textarea'), 'Testo')
    await userEvent.click(screen.getByTestId('voice-save-btn'))
    await waitFor(() => {
      expect(screen.getByTestId('voice-error')).toBeTruthy()
    })
  })
})
