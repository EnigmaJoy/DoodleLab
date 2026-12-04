// components/pocket/VoiceCapture.tsx
'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { usePocketCapture } from '@/lib/pocket-capture-context'
import { useVaultContext } from '@/lib/vault/vault-context'
import { useExperienceMode } from '@/lib/hooks/use-experience-mode'
import { getInboxRepository } from '@/lib/inbox/inbox-repository'
import { ExperienceSwitchBanner } from './ExperienceSwitchBanner'
import { PocketToast } from './PocketToast'
import styles from './VoiceCapture.module.css'

// D-03: No transcription engine available in Phase 1 — text fallback always used.
// TODO: Introduce a TranscriptionEngine interface and engine registry when
//       Web Speech API or an alternative is integrated in a later phase.

type SaveState = 'idle' | 'saving' | 'done' | 'error'

export function VoiceCapture() {
  const router  = useRouter()
  const mode    = useExperienceMode()
  const { state: vaultState } = useVaultContext()

  const [text,      setText]      = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [errorMsg,  setErrorMsg]  = useState<string | null>(null)
  const [showToast, setShowToast] = useState(false)

  const { beginCapture } = usePocketCapture()
  const endCaptureRef    = useRef<(() => void) | null>(null)
  const textareaRef      = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    endCaptureRef.current = beginCapture()
    // Focus the textarea immediately (B6 screen is text-first)
    textareaRef.current?.focus()
    return () => { endCaptureRef.current?.() }
  }, [beginCapture])

  async function handleSave() {
    const trimmed = text.trim()
    if (!trimmed) return

    // Security: never write to unencrypted fallback storage
    if (vaultState.status !== 'unlocked') {
      setErrorMsg('Æra si è bloccata. Ricarica e riprova.')
      return
    }

    setSaveState('saving')
    setErrorMsg(null)

    try {
      const repo = getInboxRepository()
      repo.capture(trimmed, 'pocket-voice')
      setSaveState('done')
      setShowToast(true)
      endCaptureRef.current?.()
    } catch {
      setSaveState('error')
      setErrorMsg('Salvataggio non riuscito. La nota è ancora qui: riprova tra un momento.')
    }
  }

  function handleClose() {
    endCaptureRef.current?.()
    router.back()
  }

  const isSaving        = saveState === 'saving'
  const hasText         = text.trim().length > 0
  const saveDisabled    = !hasText || isSaving
  const showSwitchBanner = mode !== null && mode !== 'pocket'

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
        <h1 className={styles.screenTitle}>Cattura un pensiero</h1>
      </div>

      {showSwitchBanner && <ExperienceSwitchBanner captureType="voice" />}

      {/* Paper content area */}
      <div className={styles.content}>
        <label
          className={styles.textareaLabel}
          htmlFor="voice-fallback-textarea"
        >
          Scrivi il tuo pensiero
        </label>

        <textarea
          id="voice-fallback-textarea"
          ref={textareaRef}
          className={styles.textarea}
          value={text}
          onChange={e => { setText(e.target.value); setErrorMsg(null) }}
          placeholder="Scrivi qui…"
          aria-label="Testo del pensiero"
          disabled={isSaving || saveState === 'done'}
          data-testid="voice-textarea"
        />

        {/* Note: not saved until confirmed */}
        {saveState === 'idle' && (
          <p className={styles.textareaNote}>
            Tocca il testo per correggerlo. Non è ancora salvato: lo sarà quando tocchi
            «Salva nella Inbox». L'audio viene eliminato dopo il salvataggio.
          </p>
        )}

        {isSaving && (
          <p className={styles.savingNote} role="status">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M8 5v3l2 1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Sto salvando nella Inbox… Non chiudere Æra finché non è salvata.
          </p>
        )}

        {errorMsg && (
          <p className={styles.errorNote} role="alert" data-testid="voice-error">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Pinned save button */}
      {saveState !== 'done' && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.saveBtn}
            onClick={handleSave}
            disabled={saveDisabled}
            aria-disabled={saveDisabled}
            data-testid="voice-save-btn"
          >
            {isSaving ? 'Sto salvando…' : 'Salva nella Inbox'}
          </button>
        </div>
      )}

      {/* Success toast — B5 */}
      {showToast && (
        <PocketToast
          message="Salvata nella tua Inbox."
          secondLine="La ritrovi in Æra Workspace, in Inbox."
          onDismiss={() => { setShowToast(false); router.back() }}
        />
      )}
    </div>
  )
}
