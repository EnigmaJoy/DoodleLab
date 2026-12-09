// components/RadialMenuItem.tsx
'use client'

import { forwardRef, type CSSProperties } from 'react'
import { OPEN_STAGGER_MS, CLOSE_STAGGER_MS, TAP_RETRACT_STAGGER_MS, MENU_ITEMS } from '@/lib/constants'
import { MenuSectionIcon } from './RadialMenuIcons'
import styles from './RadialMenu.module.css'

export type TapPhase = 'idle' | 'pressing' | 'flying' | 'arriving'

type MenuItem = (typeof MENU_ITEMS)[number]

interface RadialMenuItemProps {
  item:     MenuItem
  index:    number
  isOpen:   boolean
  isActive: boolean
  tapPhase: TapPhase
  isOther:  boolean
  onTap:    (id: string) => void
}

export const RadialMenuItem = forwardRef<HTMLButtonElement, RadialMenuItemProps>(
  function RadialMenuItem({ item, index, isOpen, isActive, tapPhase, isOther, onTap }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        className={styles.item}
        data-id={item.id}
        data-open={isOpen || undefined}
        data-tap-phase={tapPhase !== 'idle' ? tapPhase : undefined}
        data-tap-other={isOther || undefined}
        style={{
          '--angle':         `${item.angle - 90}deg`,
          '--stagger':       `${index * OPEN_STAGGER_MS}ms`,
          '--stagger-close': `${(MENU_ITEMS.length - 1 - index) * CLOSE_STAGGER_MS}ms`,
          '--tap-stagger':   `${index * TAP_RETRACT_STAGGER_MS}ms`,
        } as CSSProperties}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => onTap(item.id)}
      >
        <span className={styles.itemBubble} data-active={isActive || undefined}>
          <span className={styles.itemIcon} aria-hidden="true">
            <MenuSectionIcon id={item.id} size={24} />
          </span>
        </span>
        <span className={styles.itemLabel} aria-hidden="true">
          {item.label}
        </span>
      </button>
    )
  },
)

/** @deprecated Use MenuSectionIcon from RadialMenuIcons instead. */
export function ItemIcon({ id }: { id: string }) {
  return <MenuSectionIcon id={id} size={20} />
}
