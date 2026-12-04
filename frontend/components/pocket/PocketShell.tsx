// components/pocket/PocketShell.tsx
'use client'

import Link              from 'next/link'
import { useVaultContext } from '@/lib/vault/vault-context'
import { ExperienceSwitchBanner } from './ExperienceSwitchBanner'
import styles from './PocketShell.module.css'

// Inline SVG icons — no external dependency

function ReceiptIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path
        d="M5 2h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V3a1 1 0 0 1 1-1Z"
        stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"
      />
      <path d="M8 8h6M8 12h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  )
}

function MicIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <rect x="8" y="2" width="6" height="10" rx="3" stroke="currentColor" strokeWidth="1.6"/>
      <path
        d="M5 10a6 6 0 0 0 12 0M11 16v3M8 19h6"
        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
      />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="4" y="9" width="12" height="9" rx="2" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M7 9V6a3 3 0 0 1 6 0v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

interface PocketShellProps {
  /**
   * Set by ExperienceResolver when the viewport has expanded beyond pocket range
   * while a capture is active. PocketShell shows ExperienceSwitchBanner in this case.
   */
  expandedMode?: 'workspace-compact' | 'workspace-full'
}

export function PocketShell({ expandedMode }: PocketShellProps = {}) {
  const { lock } = useVaultContext()

  return (
    <div className={styles.root}>
      <div className={styles.glow} aria-hidden="true" />

      {/* Experience switch banner — shown when mode expanded during capture */}
      {expandedMode && (
        <ExperienceSwitchBanner captureType="expense" />
      )}

      <div className={styles.inner}>
        {/* ── Header ── */}
        <header className={styles.header}>
          {/* Logo */}
          <span className={styles.logo} aria-label="Æra">
            <span className={styles.logoMark} aria-hidden="true">Æ</span>
            <span className={styles.logoWord} aria-hidden="true">æra</span>
          </span>

          <div className={styles.headerActions}>
            {/*
             * Raccolta chip — links to the collection page (future).
             * TODO: replace 0 with real count from BudgetRepository + InboxRepository
             *       when those features are implemented.
             */}
            <Link
              href="/"
              className={styles.raccoltaChip}
              aria-label="Raccolta — elementi da verificare"
            >
              Raccolta
            </Link>

            {/* Lock button */}
            <button
              type="button"
              className={styles.lockBtn}
              onClick={lock}
              aria-label="Blocca ora"
            >
              <LockIcon />
            </button>
          </div>
        </header>

        {/* ── Title ── */}
        <div className={styles.titleArea}>
          <h1 className={styles.title}>Cattura il momento.</h1>
          <p className={styles.subtitle}>
            Una spesa o un pensiero: al resto pensa Æra.
          </p>
        </div>

        {/* ── Action cards ── */}
        <nav className={styles.cards} aria-label="Azioni rapide Pocket">
          <Link href="/capture/expense" className={styles.card}>
            <span className={`${styles.cardIcon} ${styles.cardIconInk}`}>
              <ReceiptIcon />
            </span>
            <span className={styles.cardText}>
              <span className={styles.cardTitle}>Registra una spesa</span>
              <span className={styles.cardSubtitle}>Scontrino o solo importo</span>
            </span>
            <span className={styles.cardChevron}><ChevronIcon /></span>
          </Link>

          <Link href="/capture/voice" className={styles.card}>
            <span className={`${styles.cardIcon} ${styles.cardIconGradient}`}>
              <MicIcon />
            </span>
            <span className={styles.cardText}>
              <span className={styles.cardTitle}>Cattura un pensiero</span>
              <span className={styles.cardSubtitle}>Scrivi: finisce nella tua Inbox</span>
            </span>
            <span className={styles.cardChevron}><ChevronIcon /></span>
          </Link>
        </nav>
      </div>
    </div>
  )
}
