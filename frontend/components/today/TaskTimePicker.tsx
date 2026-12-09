// components/today/TaskTimePicker.tsx
'use client'

import modalStyles from '@/design-system/Modal.module.css'

interface TaskTimePickerProps {
  value:      string
  deadlineId: string
  hintId:     string
  isDraft?:   boolean
  onChange:   (value: string) => void
}

/** 5-minute interval slots, 00:00 → 23:55 */
const TIME_OPTIONS: string[] = []
for (let h = 0; h < 24; h++) {
  for (let m = 0; m < 60; m += 5) {
    TIME_OPTIONS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
  }
}

export function TaskTimePicker({ value, deadlineId, hintId, isDraft, onChange }: TaskTimePickerProps) {
  // If a previously-saved value doesn't land on a 30-min slot, include it so the select renders correctly
  const options = value && !TIME_OPTIONS.includes(value)
    ? [...TIME_OPTIONS, value].sort()
    : TIME_OPTIONS

  return (
    <select
      id={deadlineId}
      className={`${modalStyles.field} ${modalStyles.selectPill}`}
      value={value}
      aria-describedby={hintId}
      data-draft={isDraft || undefined}
      style={{ width: 'auto', minWidth: '150px', height: '52px', borderRadius: '16px', cursor: 'pointer' }}
      onChange={e => onChange(e.target.value)}
    >
      <option value="" style={{ color: '#1a1a1a', background: '#ffffff' }}>Nessun orario</option>
      {options.map(t => (
        <option key={t} value={t} style={{ color: '#1a1a1a', background: '#ffffff' }}>{t}</option>
      ))}
    </select>
  )
}
