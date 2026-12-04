// components/pocket/ExpenseCapture.tsx
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { usePocketCapture } from '@/lib/pocket-capture-context'
import { useExperienceMode } from '@/lib/hooks/use-experience-mode'
import { ExperienceSwitchBanner } from './ExperienceSwitchBanner'
import { PocketToast } from './PocketToast'
import styles from './ExpenseCapture.module.css'

// ── Amount formatting ─────────────────────────────────────────────────────────

/**
 * Formats a cents integer (e.g. 450) as Italian currency "€ 4,50".
 * Returns "€ 0,00" for 0 or null input.
 */
function formatCents(cents: number): string {
  return (cents / 100).toLocaleString('it-IT', {
    style:                 'currency',
    currency:              'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

// ── Component ─────────────────────────────────────────────────────────────────

type ToastState = { message: string; secondLine?: string } | null

export function ExpenseCapture() {
  const router = useRouter()
  const mode   = useExperienceMode()

  // Amount stored as a string of digit characters representing cents
  // e.g. "450" = € 4,50. Max 7 digits = € 99.999,99.
  const [digitStr,       setDigitStr]       = useState('')
  const [toast,          setToast]          = useState<ToastState>(null)
  const [saveAttempted,  setSaveAttempted]  = useState(false)
  // VisualViewport: keyboard height offset for pinned save button
  const [saveBtnBottom,  setSaveBtnBottom]  = useState(0)

  // Signal active capture to ExperienceResolver
  const { beginCapture } = usePocketCapture()
  const endCaptureRef    = useRef<(() => void) | null>(null)

  useEffect(() => {
    endCaptureRef.current = beginCapture()
    return () => { endCaptureRef.current?.() }
  }, [beginCapture])

  // VisualViewport API: pin save button just above the keyboard
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null
    if (!vv) return

    function update() {
      const keyboardTop  = (vv?.height ?? window.innerHeight) + (vv?.offsetTop ?? 0)
      const offset       = Math.max(0, window.innerHeight - keyboardTop)
      setSaveBtnBottom(offset)
    }

    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    update()
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])

  const cents      = parseInt(digitStr || '0', 10)
  const hasAmount  = cents > 0
  const displayAmt = formatCents(cents)

  function handleDigit(d: string) {
    setDigitStr(prev => prev.length >= 7 ? prev : prev + d)
    setSaveAttempted(false)
  }

  function handleDelete() {
    setDigitStr(prev => prev.slice(0, -1))
    setSaveAttempted(false)
  }

  function handleClose() {
    endCaptureRef.current?.()
    router.back()
  }

  function handleSave() {
    if (!hasAmount) {
      setSaveAttempted(true)
      return
    }
    // TODO: wire to BudgetRepository.addEntry({ amountCents: cents, ... }) when implemented.
    // Phase 1 placeholder: show informational toast and release capture lock.
    endCaptureRef.current?.()
    setToast({
      message:    'Funzione in arrivo',
      secondLine: 'Il budget sarà disponibile a breve.',
    })
  }

  // Show switch banner when viewport expanded during active capture
  const showSwitchBanner = mode !== null && mode !== 'pocket'

  const saveBtnBottomStyle =
    `max(calc(env(safe-area-inset-bottom, 0px) + 16px), ${saveBtnBottom + 16}px)`

  return (
    <div className={styles.root}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={handleClose}
          aria-label="Chiudi"
        >
          ✕
        </button>
        <h1 className={styles.screenTitle}>Nuova spesa</h1>
      </div>

      {showSwitchBanner && <ExperienceSwitchBanner captureType="expense" />}

      {/* Paper content area */}
      <div className={styles.content}>
        {/* Amount */}
        <label className={styles.amountLabel} htmlFor="amount-display">
          Importo
        </label>
        <div
          id="amount-display"
          role="text"
          aria-live="polite"
          aria-atomic="true"
          aria-label={`Importo: ${displayAmt}`}
          className={styles.amountDisplay}
          data-testid="amount-display"
        >
          {displayAmt}
        </div>

        {saveAttempted && !hasAmount && (
          <p role="alert" className={styles.amountError} data-testid="amount-error">
            Scrivi un importo maggiore di zero.
          </p>
        )}

        {/*
         * Scan receipt pill — placeholder for Phase 2 camera integration.
         * TODO: implement camera capture (getUserMedia or input[capture]) in Phase 2.
         */}
        <button
          type="button"
          className={styles.scanPill}
          disabled
          aria-disabled="true"
          title="Funzione in arrivo"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.3"/>
            <rect x="10" y="2" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.3"/>
            <rect x="2" y="10" width="4" height="4" rx="0.8" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M10 12.5h3M11.5 10v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          Scansiona scontrino
        </button>

        {/* Optional fields */}
        <fieldset className={styles.optionals}>
          <legend className={styles.optionalsLabel}>Facoltativi</legend>
          <div className={styles.optionPills}>
            <span className={styles.optionPill}>
              {new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}
            </span>
            {/* TODO: open date-picker bottom sheet (Phase 2) */}
            <button type="button" className={styles.optionPill} disabled aria-disabled="true">
              Categoria
            </button>
            <button type="button" className={styles.optionPill} disabled aria-disabled="true">
              Pagamento
            </button>
            <button type="button" className={styles.optionPill} disabled aria-disabled="true">
              Nota
            </button>
          </div>
        </fieldset>

        {/* Custom numeric keypad */}
        <div
          className={styles.keypad}
          role="group"
          aria-label="Tastiera importo"
        >
          {[
            ['1','2','3'],
            ['4','5','6'],
            ['7','8','9'],
            [',','0','⌫'],
          ].map((row, ri) => (
            <div key={ri} className={styles.keypadRow}>
              {row.map(key => {
                if (key === ',') {
                  return (
                    <button key="comma" type="button" className={styles.key} onClick={() => {}}>
                      ,
                    </button>
                  )
                }
                if (key === '⌫') {
                  return (
                    <button
                      key="del" type="button" className={styles.key}
                      onClick={handleDelete} aria-label="Cancella cifra"
                    >
                      ⌫
                    </button>
                  )
                }
                return (
                  <button
                    key={key} type="button" className={styles.key}
                    onClick={() => handleDigit(key)}
                    aria-label={`Cifra ${key}`}
                  >
                    {key}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Pinned save button */}
      <div
        className={styles.saveBar}
        style={{ bottom: saveBtnBottomStyle }}
      >
        <button
          type="button"
          className={styles.saveBtn}
          onClick={handleSave}
          disabled={!hasAmount && saveAttempted}
          aria-disabled={saveAttempted && !hasAmount}
          data-testid="save-btn"
        >
          {hasAmount ? `Salva · ${displayAmt}` : 'Salva'}
        </button>
      </div>

      {toast && (
        <PocketToast
          message={toast.message}
          secondLine={toast.secondLine}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  )
}
