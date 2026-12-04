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
