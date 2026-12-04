// components/WorkspaceOnly.tsx
'use client'

import Link from 'next/link'
import { useExperienceMode } from '@/lib/hooks/use-experience-mode'
import styles from './WorkspaceOnly.module.css'

interface WorkspaceOnlyProps {
  children: React.ReactNode
}

/**
 * Renders children only when viewport ≥ 768 px (workspace modes).
 * On pocket viewports, shows a friendly notice with a link back to Pocket home.
 *
 * NOT a security gate — authentication and vault rules are enforced by AppGate.
 * No redirect loop risk: returns to '/' (PocketShell), not to this same page.
 */
export function WorkspaceOnly({ children }: WorkspaceOnlyProps) {
  const mode = useExperienceMode()

  // null: SSR or resolving — gradient screen matches AppGate's loading state
  if (mode === null) return <div className={styles.gateScreen} aria-hidden="true" />

  if (mode === 'pocket') {
    return (
      <div className={styles.notice}>
        <div className={styles.card} role="main">
          <span className={styles.icon} aria-hidden="true">
            {/* Expand icon */}
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M5 12V5h7M20 5h7v7M27 20v7h-7M12 27H5v-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
          <h1 className={styles.title}>Schermata non disponibile</h1>
          <p className={styles.body}>
            Questa sezione di Æra è disponibile su uno schermo più grande.
            Puoi continuare a usare Æra Pocket per registrare spese e catturare pensieri.
          </p>
          <Link href="/" className={styles.action}>
            Torna a Æra Pocket
          </Link>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
