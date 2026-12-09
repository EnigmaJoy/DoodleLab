// components/RadialMenu.tsx
'use client'

import { useEffect, useRef, useState, type RefObject, type CSSProperties } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { MENU_ITEMS, TAP_FLY_DELAY_MS, TAP_NAVIGATE_DELAY_MS, TAP_TOTAL_MS } from '@/lib/constants'
import { RadialMenuItem, type TapPhase } from './RadialMenuItem'
import { MenuSectionIcon } from './RadialMenuIcons'
import styles from './RadialMenu.module.css'

interface TapState {
  itemId: string | null
  phase:  TapPhase
}

interface RadialMenuProps {
  visible:              boolean
  isOpen:               boolean
  onOpen:               () => void
  onClose:              () => void
  onExitRequest:        () => void
  firstItemRef:         RefObject<HTMLButtonElement | null>
  firstFallbackItemRef: RefObject<HTMLAnchorElement | null>
  centerButtonRef:      RefObject<HTMLButtonElement | null>
}

export function RadialMenu({
  visible,
  isOpen,
  onOpen,
  onClose,
  onExitRequest,
  firstItemRef,
  firstFallbackItemRef,
  centerButtonRef,
}: RadialMenuProps) {
  const router   = useRouter()
  const pathname = usePathname()

  const [tapState, setTapState] = useState<TapState>({ itemId: null, phase: 'idle' })
  const tapTimeouts = useRef<ReturnType<typeof setTimeout>[]>([])

  function clearTapTimeouts() {
    tapTimeouts.current.forEach(clearTimeout)
    tapTimeouts.current = []
  }

  function handleItemTap(id: string) {
    if (tapState.phase !== 'idle') return
    clearTapTimeouts()

    setTapState({ itemId: id, phase: 'pressing' })

    const t1 = setTimeout(() => {
      setTapState({ itemId: id, phase: 'flying' })
    }, TAP_FLY_DELAY_MS)

    const t2 = setTimeout(() => {
      router.push(`/${id}`)
      setTapState({ itemId: id, phase: 'arriving' })
      onClose()
    }, TAP_NAVIGATE_DELAY_MS)

    const t3 = setTimeout(() => {
      setTapState({ itemId: null, phase: 'idle' })
    }, TAP_TOTAL_MS)

    tapTimeouts.current = [t1, t2, t3]
  }

  // Cancel tap animation if menu closes by other means (Escape, etc.)
  useEffect(() => {
    if (!isOpen && tapState.phase !== 'idle') {
      clearTapTimeouts()
      setTapState({ itemId: null, phase: 'idle' })
    }
  }, [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        const switcher = document.querySelector('.palette-switcher')
        if (switcher?.contains(e.target as Node)) return
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Cleanup timeouts on unmount
  useEffect(() => () => clearTapTimeouts(), [])

  const isTapping = tapState.phase !== 'idle'

  return (
    <nav
      className={`screen ${styles.root}`}
      aria-label="Navigazione principale"
      data-hidden={!visible || undefined}
      inert={!visible || undefined}
      aria-hidden={!visible || undefined}
      style={{
        '--bg-from': 'var(--gradient-start, #1E3A8A)',
        '--bg-to':   'var(--gradient-end,   #6D28D9)',
      } as CSSProperties}
    >
      {/* Decorative glows */}
      <div className={`${styles.glow} ${styles.glow1}`} data-glow aria-hidden="true" />
      <div className={`${styles.glow} ${styles.glow2}`} data-glow aria-hidden="true" />
      <div className={`${styles.glow} ${styles.glow3}`} data-glow aria-hidden="true" />

      {/* Items — inert when closed so Tab only reaches the center button */}
      <div
        className={styles.items}
        id="radial-items"
        inert={!isOpen || undefined}
      >
        {/* Radial layout: visible above 500 px */}
        <div className={styles.radialLayout}>
          {MENU_ITEMS.map((item, index) => {
            const isTapped   = tapState.itemId === item.id
            const phase: TapPhase = isTapped ? tapState.phase : 'idle'
            const sectionPath = `/${item.id}`
            const isActive    = pathname === sectionPath || pathname.startsWith(`${sectionPath}/`)

            return (
              <RadialMenuItem
                key={item.id}
                item={item}
                index={index}
                isOpen={isOpen}
                isActive={isActive}
                tapPhase={phase}
                isOther={isTapping && !isTapped}
                onTap={handleItemTap}
                ref={index === 0 ? firstItemRef : undefined}
              />
            )
          })}
        </div>

        {/* Linear fallback: visible below 500 px */}
        <ul className={styles.fallback} aria-label="Navigazione - lista">
          {MENU_ITEMS.map((item, index) => (
            <li key={item.id} className={styles.fallbackItem}>
              <Link
                href={`/${item.id}`}
                ref={index === 0 ? firstFallbackItemRef : undefined}
              >
                <span aria-hidden="true">
                  <MenuSectionIcon id={item.id} size={20} />
                </span>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Center toggle button */}
      <button
        ref={centerButtonRef}
        className={styles.center}
        type="button"
        onClick={isOpen ? onClose : onOpen}
        aria-expanded={isOpen}
        aria-controls="radial-items"
        aria-label={isOpen ? 'Chiudi il menu' : 'Apri il menu'}
        data-pulse={tapState.phase === 'arriving' || undefined}
      >
        <span className={styles.bars} aria-hidden="true">
          <span className={`${styles.bar} ${styles.barTop}`}    />
          <span className={`${styles.bar} ${styles.barBottom}`} />
        </span>
      </button>

      {/* Satellite row — visible only when menu is open */}
      {isOpen && (
        <div className={styles.satelliteRow}>
          <Link href="/settings" className={styles.satellite} aria-label="Impostazioni">
            <span className={styles.satelliteLabel} aria-hidden="true">Impostazioni</span>
            <span className={styles.satelliteBubble}>
              <MenuSectionIcon id="settings" size={20} />
            </span>
          </Link>
          <button
            type="button"
            className={styles.satellite}
            onClick={onExitRequest}
            aria-label="Esci"
          >
            <span className={styles.satelliteLabel} aria-hidden="true">Esci</span>
            <span className={styles.satelliteBubble}>
              <MenuSectionIcon id="exit" size={20} />
            </span>
          </button>
        </div>
      )}
    </nav>
  )
}
