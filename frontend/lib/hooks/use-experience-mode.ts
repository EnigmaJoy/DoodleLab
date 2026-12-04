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
