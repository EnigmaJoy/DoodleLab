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
