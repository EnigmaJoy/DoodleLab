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
