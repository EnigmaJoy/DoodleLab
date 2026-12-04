// components/pocket/PocketToast.tsx
'use client'

import { useEffect, useRef } from 'react'
import styles from './PocketToast.module.css'

/** How long the toast stays visible before auto-dismiss (ms). D-06 */
export const TOAST_DURATION_MS = 6_000

interface PocketToastProps {
  message:      string
  secondLine?:  string
  actionLabel?: string
  onAction?:    () => void
  onDismiss:    () => void
}

/**
 * Bottom toast. Auto-dismisses after TOAST_DURATION_MS ms.
 * Pauses the timer while the pointer is over the toast.
 * Announced via role="status" (aria-live polite).
 */
export function PocketToast({
  message,
  secondLine,
  actionLabel,
  onAction,
  onDismiss,
}: PocketToastProps) {
  const timerRef  = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pausedRef = useRef(false)
  // Keep latest onDismiss in ref to avoid stale closure
  const dismissRef = useRef(onDismiss)
  dismissRef.current = onDismiss

  function schedule() {
    timerRef.current = setTimeout(() => dismissRef.current(), TOAST_DURATION_MS)
  }

  function cancel() {
    if (timerRef.current) clearTimeout(timerRef.current)
  }

  useEffect(() => {
    schedule()
    return cancel
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      role="status"
      aria-live="polite"
      className={styles.root}
      onPointerEnter={() => { pausedRef.current = true; cancel() }}
      onPointerLeave={() => { pausedRef.current = false; schedule() }}
    >
      <div className={styles.content}>
        <span className={styles.message}>{message}</span>
        {secondLine && <span className={styles.secondLine}>{secondLine}</span>}
      </div>
      {actionLabel && onAction && (
        <button type="button" className={styles.action} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
