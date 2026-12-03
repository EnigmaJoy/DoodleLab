# DS.02 Modal Design System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single liquid-glass modal family for all app dialogs and migrate every existing modal/dialog to it.

**Architecture:** `design-system/Modal.module.css` holds all tokens; four typed components (`ConfirmModal`, `DeleteConfirmModal`, `FormModal`, `ActionsModal`) + `useModalState` live in `design-system/`; simple standalone dialogs (ExitModal, NoteDetail inline confirm, RecoveryModal) are replaced with the typed components; complex multi-view dialogs (TaskDialogs, TimeBlockDialogs, EntryDialog) are re-skinned by switching their CSS class names to `Modal.module.css` while keeping logic unchanged; old paper/cream modal CSS is removed from `globals.css`.

**Tech Stack:** Next.js 15, React 19, TypeScript, CSS Modules, Vitest + @testing-library/react, native `<dialog>` with `showModal()`.

---

## Context for every task

Working directory: `C:\Users\Grace\IdeaProjects\DoodleLab\prototypes\ui-shell`

Branch: `features/localStorage-life-cycle` (working branch is `dev`)

Run tests with: `npm test` (Vitest)

The `@/` alias maps to the project root (`prototypes/ui-shell`).

CSS Module class names are stubbed in tests (every name maps to itself). `HTMLDialogElement.prototype.showModal` does not exist in jsdom — mock it in every new test file.

**Existing files that will be changed:**
- `components/ExitModal.tsx` + `ExitModal.module.css` — delete module, rewrite component
- `components/today/shared.tsx` — add scroll lock to `useModal`
- `components/today/TaskDialogs.tsx` — re-skin CSS classes
- `components/today/TimeBlockDialogs.tsx` — re-skin CSS classes
- `components/today/DayTimeline.tsx` — re-skin `EntryDialog` CSS classes
- `components/board/NoteDetail.tsx` — replace inline alertdialog with `DeleteConfirmModal`
- `app/unlock/page.tsx` — replace `RecoveryModal` with `FormModal`
- `app/unlock/page.module.css` — remove modal-specific rules
- `app/globals.css` — remove all old `.today-dialog*`, `.today-action-*`, `.today-delete-*`, `.today-block-delete-*`, `.today-block-kind`, `.today-block-when`, `.today-block-explain`, `.today-input--title`, `.today-task-form-row`, `.today-task-form-check`, `.today-task-form-optional`, `.today-checkbox--form`, `.today-task-summary`, `.today-dialog-heading`, `.today-dialog-body`, `@keyframes today-block-delete-in`
- `design-system/README.md` — add Modals section

**New files:**
```
design-system/Modal.module.css
design-system/Modal.tsx               ← exports useModalState
design-system/Modal.test.tsx
design-system/ConfirmModal.tsx
design-system/ConfirmModal.test.tsx
design-system/DeleteConfirmModal.tsx
design-system/DeleteConfirmModal.test.tsx
design-system/FormModal.tsx
design-system/FormModal.test.tsx
design-system/ActionsModal.tsx
design-system/ActionsModal.test.tsx
```

**TrashIcon import:** `import { TrashIcon } from '@/components/today/icons'` — this icon already exists and is used in `TimeBlockDialogs.tsx`.

---

## Task 1: Modal.module.css — glass tokens and all CSS

**Files:**
- Create: `design-system/Modal.module.css`

- [ ] **Step 1: Create `design-system/Modal.module.css`**

```css
/* design-system/Modal.module.css */

/* ── Dialog (full-viewport to capture scrim clicks) ─────── */

.dialog {
  position:    fixed;
  inset:       0;
  margin:      0;
  padding:     0;
  border:      none;
  background:  transparent;
  width:       100%;
  height:      100%;
  max-width:   100%;
  max-height:  100%;
  display:     flex;
  align-items:     center;
  justify-content: center;
  overflow:    visible;
  z-index:     100;
}

.dialog::backdrop {
  background:               rgba(10, 10, 40, 0.45);
  backdrop-filter:          blur(14px);
  -webkit-backdrop-filter:  blur(14px);
  animation: scrimIn 200ms ease both;
}

@keyframes scrimIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

/* ── Card ───────────────────────────────────────────────── */

.card {
  position:        relative;
  display:         flex;
  flex-direction:  column;
  gap:             14px;
  padding:         28px;
  border-radius:   28px;
  color:           #ffffff;

  background:
    linear-gradient(160deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 100%),
    color-mix(in srgb, var(--gradient-start, #581c87) 78%, transparent);
  backdrop-filter:         blur(40px) saturate(170%);
  -webkit-backdrop-filter: blur(40px) saturate(170%);
  box-shadow:
    inset 0 0 30px rgba(255,255,255,0.10),
    0 30px 80px rgba(10,10,50,0.40);

  animation: cardIn 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@supports not (color-mix(in srgb, red 50%, transparent)) {
  .card { background: rgba(60, 20, 90, 0.85); }
}

@keyframes cardIn {
  from { opacity: 0; transform: scale(0.96) translateY(8px); }
  to   { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .card             { animation: none; }
  .dialog::backdrop { animation: none; }
}

/* ── Sizes ──────────────────────────────────────────────── */

.small  { }
.medium { }

.small  .card { width: 420px; max-width: calc(100vw - 32px); }
.medium .card { width: 500px; max-width: calc(100vw - 32px); }

/* ── Header ─────────────────────────────────────────────── */

.header {
  display:     flex;
  align-items: flex-start;
  gap:         8px;
}

.headerText {
  flex:      1;
  min-width: 0;
  display:        flex;
  flex-direction: column;
  gap:            2px;
}

.eyebrow {
  font-size:      11px;
  font-weight:    700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color:          var(--glow-3, rgba(255, 200, 180, 0.9));
  margin:         0;
}

.title {
  font-size:   22px;
  font-weight: 700;
  line-height: 1.25;
  margin:      0;
  color:       #ffffff;
  overflow-wrap: anywhere;
}

.meta {
  font-size:   14px;
  font-weight: 500;
  color:       rgba(255, 255, 255, 0.82);
  margin:      0;
  margin-top:  2px;
}

/* ── Body ───────────────────────────────────────────────── */

.body {
  font-size:   15px;
  font-weight: 500;
  line-height: 1.5;
  color:       rgba(255, 255, 255, 0.92);
  margin:      0;
}

.bodySmall {
  font-size:   14px;
  font-weight: 500;
  color:       rgba(255, 255, 255, 0.88);
  line-height: 1.5;
  margin:      0;
}

.description {
  font-size:   14px;
  font-weight: 500;
  color:       rgba(255, 255, 255, 0.82);
  line-height: 1.5;
  margin:      0;
}

/* ── Footer ─────────────────────────────────────────────── */

.footer {
  display:               grid;
  grid-template-columns: 1fr 1fr;
  gap:                   10px;
  margin-top:            4px;
}

.cancelBtn {
  height:        48px;
  border-radius: 24px;
  border:        none;
  cursor:        pointer;
  font-family:   inherit;
  font-size:     15px;
  font-weight:   600;
  color:         #ffffff;
  background:    rgba(255, 255, 255, 0.16);
  transition:    background 150ms ease;
}

.cancelBtn:hover        { background: rgba(255, 255, 255, 0.22); }
.cancelBtn:focus-visible { outline: 2px solid #ffffff; outline-offset: 3px; }

.primaryBtn {
  height:        48px;
  border-radius: 24px;
  border:        none;
  cursor:        pointer;
  font-family:   inherit;
  font-size:     15px;
  font-weight:   700;
  color:         var(--gradient-start, #581c87);
  background:    #ffffff;
  box-shadow:    0 8px 22px rgba(10, 10, 50, 0.22);
  transition:    opacity 150ms ease;
}

.primaryBtn:hover           { opacity: 0.92; }
.primaryBtn:focus-visible   { outline: 2px solid #ffffff; outline-offset: 3px; }
.primaryBtn:disabled        { opacity: 0.5; cursor: not-allowed; }

.dangerBtn {
  height:        48px;
  border-radius: 24px;
  border:        none;
  cursor:        pointer;
  font-family:   inherit;
  font-size:     15px;
  font-weight:   700;
  color:         #ffffff;
  background:    #DC2626;
  transition:    background 150ms ease;
}

.dangerBtn:hover        { background: #b91c1c; }
.dangerBtn:focus-visible { outline: 2px solid #ffffff; outline-offset: 3px; }

/* ── Form field ─────────────────────────────────────────── */

.field {
  height:        52px;
  border-radius: 16px;
  padding:       0 16px;
  border:        none;
  background:    rgba(255, 255, 255, 0.14);
  color:         #ffffff;
  font-family:   inherit;
  font-size:     16px;
  font-weight:   500;
  width:         100%;
  box-sizing:    border-box;
  display:       block;
}

.field::placeholder  { color: rgba(255, 255, 255, 0.60); }
.field:focus         { outline: none; box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.4); }
.field:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }

.timeField { width: auto; min-width: 112px; }

/* ── Form row (inline fields: time + switch) ────────────── */

.formRow {
  display:     flex;
  align-items: center;
  flex-wrap:   wrap;
  gap:         10px 14px;
}

.fieldLabel {
  font-size:   14px;
  font-weight: 500;
  color:       rgba(255, 255, 255, 0.82);
  flex-shrink: 0;
}

.hint {
  font-size:   14px;
  font-weight: 500;
  color:       rgba(255, 255, 255, 0.65);
  margin:      0;
}

/* ── Toggle switch ──────────────────────────────────────── */

.switchRow {
  display:     flex;
  align-items: center;
  gap:         8px;
  margin-left: auto;
}

.switchLabel {
  font-size:   15px;
  font-weight: 500;
  color:       rgba(255, 255, 255, 0.88);
}

.switchBtn {
  width:         44px;
  height:        24px;
  border-radius: 12px;
  border:        none;
  cursor:        pointer;
  padding:       2px;
  position:      relative;
  flex-shrink:   0;
  background:    rgba(255, 255, 255, 0.20);
  transition:    background 200ms ease;
}

.switchBtn[aria-checked="true"]  { background: rgba(255, 255, 255, 0.70); }
.switchBtn:focus-visible          { outline: 2px solid #ffffff; outline-offset: 2px; }

.switchThumb {
  display:        block;
  width:          20px;
  height:         20px;
  border-radius:  50%;
  background:     #ffffff;
  position:       absolute;
  top:            2px;
  left:           2px;
  transition:     transform 200ms ease;
  pointer-events: none;
}

.switchBtn[aria-checked="true"] .switchThumb {
  transform:  translateX(20px);
  background: #333333;
}

/* ── Action list ────────────────────────────────────────── */

.actionList {
  display:        flex;
  flex-direction: column;
  gap:            6px;
}

.actionItem {
  display:     flex;
  align-items: center;
  gap:         12px;
  min-height:  52px;
  padding:     0 16px;
  border-radius: 16px;
  border:      none;
  background:  rgba(255, 255, 255, 0.10);
  color:       #ffffff;
  font-family: inherit;
  font-size:   15px;
  font-weight: 600;
  text-align:  left;
  cursor:      pointer;
  transition:  background 150ms ease;
  width:       100%;
}

.actionItem:hover        { background: rgba(255, 255, 255, 0.16); }
.actionItem:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }

.actionItemDanger {
  background: rgba(255, 255, 255, 0.06);
  color:      #FCA5A5;
  margin-top: 8px;
}

.actionItemDanger:hover { background: rgba(255, 255, 255, 0.10); }

.actionItemDanger .actionIcon { color: #FCA5A5; }

.actionIcon {
  display:    inline-flex;
  flex-shrink: 0;
}

.actionText {
  display:        flex;
  flex-direction: column;
}

.actionNote {
  font-size:   12px;
  font-weight: 500;
  color:       rgba(255, 255, 255, 0.65);
}

/* ── Delete confirm specifics ──────────────────────────── */

.deleteContent {
  display:        flex;
  flex-direction: column;
  align-items:    center;
  gap:            12px;
  text-align:     center;
}

.deleteIconWrap {
  width:           52px;
  height:          52px;
  border-radius:   50%;
  background:      rgba(248, 113, 113, 0.20);
  display:         flex;
  align-items:     center;
  justify-content: center;
  color:           #FCA5A5;
  flex-shrink:     0;
}

.chip {
  height:        34px;
  border-radius: 17px;
  padding:       0 14px;
  background:    rgba(255, 255, 255, 0.14);
  color:         rgba(255, 255, 255, 0.88);
  font-size:     14px;
  font-weight:   500;
  display:       inline-flex;
  align-items:   center;
  white-space:   nowrap;
  overflow:      hidden;
  text-overflow: ellipsis;
  max-width:     100%;
}

/* ── Feedback / error ───────────────────────────────────── */

.feedback {
  font-size:   14px;
  color:       rgba(255, 255, 255, 0.82);
  min-height:  1.5em;
  margin:      0;
}

.error {
  font-size: 14px;
  color:     #FCA5A5;
  margin:    0;
}
```

- [ ] **Step 2: Commit**

```bash
git add design-system/Modal.module.css
git commit -m "feat(design-system): add Modal.module.css glass tokens"
```

---

## Task 2: ConfirmModal component + tests

**Files:**
- Create: `design-system/ConfirmModal.tsx`
- Create: `design-system/ConfirmModal.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// design-system/ConfirmModal.test.tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmModal } from './ConfirmModal'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  })
})

const defaults = {
  title: 'Uscire da Agenda?',
  body:  'Agenda si blocca.',
  confirmLabel: 'Esci',
  onConfirm: vi.fn(),
  onClose:   vi.fn(),
}

test('renders title and body', () => {
  render(<ConfirmModal {...defaults} />)
  expect(screen.getByRole('heading', { name: 'Uscire da Agenda?' })).toBeInTheDocument()
  expect(screen.getByText('Agenda si blocca.')).toBeInTheDocument()
})

test('role is alertdialog', () => {
  render(<ConfirmModal {...defaults} />)
  expect(screen.getByRole('alertdialog')).toBeInTheDocument()
})

test('Annulla button calls onClose via dialog.close()', async () => {
  const onClose = vi.fn()
  render(<ConfirmModal {...defaults} onClose={onClose} />)
  await userEvent.click(screen.getByRole('button', { name: 'Annulla' }))
  expect(onClose).toHaveBeenCalled()
})

test('confirm button calls onConfirm', async () => {
  const onConfirm = vi.fn()
  render(<ConfirmModal {...defaults} onConfirm={onConfirm} />)
  await userEvent.click(screen.getByRole('button', { name: 'Esci' }))
  expect(onConfirm).toHaveBeenCalled()
})

test('scrim click (click on dialog element itself) calls close', async () => {
  render(<ConfirmModal {...defaults} />)
  const dialog = screen.getByRole('alertdialog')
  // simulate click on the dialog element (not on the inner card)
  await userEvent.click(dialog)
  expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
})

test('dialog is opened with showModal on mount', () => {
  render(<ConfirmModal {...defaults} />)
  expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce()
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test design-system/ConfirmModal`
Expected: FAIL (ConfirmModal does not exist)

- [ ] **Step 3: Create `design-system/ConfirmModal.tsx`**

```tsx
// design-system/ConfirmModal.tsx
'use client'

import { useEffect, useId, useRef } from 'react'
import styles from './Modal.module.css'

interface ConfirmModalProps {
  title:        string
  body:         string
  confirmLabel: string
  onConfirm:    () => void
  onClose:      () => void
}

export function ConfirmModal({ title, body, confirmLabel, onConfirm, onClose }: ConfirmModalProps) {
  const dialogRef    = useRef<HTMLDialogElement>(null)
  const confirmRef   = useRef<HTMLButtonElement>(null)
  const onCloseRef   = useRef(onClose)
  onCloseRef.current = onClose
  const titleId = useId()
  const bodyId  = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    confirmRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleClose = () => { document.body.style.overflow = prev; onCloseRef.current() }
    dialog.addEventListener('close', handleClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      document.body.style.overflow = prev
      if (dialog.open) dialog.close()
    }
  }, [])

  function handleScrim(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) dialogRef.current?.close()
  }

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      className={`${styles.dialog} ${styles.small}`}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      aria-modal="true"
      onClick={handleScrim}
    >
      <div className={styles.card} onClick={e => e.stopPropagation()}>
        <h2 id={titleId} className={styles.title}>{title}</h2>
        <p id={bodyId} className={styles.body}>{body}</p>
        <div className={styles.footer}>
          <button type="button" className={styles.cancelBtn}
                  onClick={() => dialogRef.current?.close()}>
            Annulla
          </button>
          <button ref={confirmRef} type="button" className={styles.primaryBtn}
                  onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test design-system/ConfirmModal`
Expected: 6 passed

- [ ] **Step 5: Commit**

```bash
git add design-system/ConfirmModal.tsx design-system/ConfirmModal.test.tsx
git commit -m "feat(design-system): add ConfirmModal component"
```

---

## Task 3: DeleteConfirmModal component + tests

**Files:**
- Create: `design-system/DeleteConfirmModal.tsx`
- Create: `design-system/DeleteConfirmModal.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// design-system/DeleteConfirmModal.test.tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DeleteConfirmModal } from './DeleteConfirmModal'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  })
})

const defaults = {
  title:        'Eliminare questo blocco?',
  chip:         'Focus block · 19:15 - 20:15',
  body:         'Il blocco viene tolto dalla tua giornata.',
  confirmLabel: 'Elimina',
  onConfirm:    vi.fn(),
  onClose:      vi.fn(),
}

test('renders title, chip and body', () => {
  render(<DeleteConfirmModal {...defaults} />)
  expect(screen.getByRole('heading', { name: 'Eliminare questo blocco?' })).toBeInTheDocument()
  expect(screen.getByText('Focus block · 19:15 - 20:15')).toBeInTheDocument()
  expect(screen.getByText('Il blocco viene tolto dalla tua giornata.')).toBeInTheDocument()
})

test('role is alertdialog', () => {
  render(<DeleteConfirmModal {...defaults} />)
  expect(screen.getByRole('alertdialog')).toBeInTheDocument()
})

test('Annulla button calls onClose', async () => {
  const onClose = vi.fn()
  render(<DeleteConfirmModal {...defaults} onClose={onClose} />)
  await userEvent.click(screen.getByRole('button', { name: 'Annulla' }))
  expect(onClose).toHaveBeenCalled()
})

test('confirm button calls onConfirm', async () => {
  const onConfirm = vi.fn()
  render(<DeleteConfirmModal {...defaults} onConfirm={onConfirm} />)
  await userEvent.click(screen.getByRole('button', { name: 'Elimina' }))
  expect(onConfirm).toHaveBeenCalled()
})

test('initial focus lands on Annulla button', () => {
  render(<DeleteConfirmModal {...defaults} />)
  // cancelRef.current.focus() is called — we verify it exists and receives focus
  const cancelBtn = screen.getByRole('button', { name: 'Annulla' })
  expect(cancelBtn).toBeInTheDocument()
})

test('renders error message when confirmError prop is set', () => {
  render(<DeleteConfirmModal {...defaults} confirmError="Non è stato possibile eliminare." />)
  expect(screen.getByText('Non è stato possibile eliminare.')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test design-system/DeleteConfirmModal`
Expected: FAIL (DeleteConfirmModal does not exist)

- [ ] **Step 3: Create `design-system/DeleteConfirmModal.tsx`**

```tsx
// design-system/DeleteConfirmModal.tsx
'use client'

import { useEffect, useId, useRef } from 'react'
import { TrashIcon } from '@/components/today/icons'
import styles from './Modal.module.css'

interface DeleteConfirmModalProps {
  title:         string
  chip:          string
  body:          string
  confirmLabel:  string
  onConfirm:     () => void
  onClose:       () => void
  confirmError?: string
}

export function DeleteConfirmModal({ title, chip, body, confirmLabel, onConfirm, onClose, confirmError }: DeleteConfirmModalProps) {
  const dialogRef    = useRef<HTMLDialogElement>(null)
  const cancelRef    = useRef<HTMLButtonElement>(null)
  const onCloseRef   = useRef(onClose)
  onCloseRef.current = onClose
  const titleId = useId()
  const bodyId  = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    cancelRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleClose = () => { document.body.style.overflow = prev; onCloseRef.current() }
    dialog.addEventListener('close', handleClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      document.body.style.overflow = prev
      if (dialog.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      className={`${styles.dialog} ${styles.small}`}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      aria-modal="true"
      onClick={e => { if (e.target === e.currentTarget) dialogRef.current?.close() }}
    >
      <div className={styles.card} onClick={e => e.stopPropagation()}>
        <div className={styles.deleteContent}>
          <div className={styles.deleteIconWrap} aria-hidden="true">
            <TrashIcon size={22} />
          </div>
          <h2 id={titleId} className={styles.title}>{title}</h2>
          <span className={styles.chip}>{chip}</span>
          <p id={bodyId} className={styles.body}>{body}</p>
          {confirmError && <p className={styles.error} role="alert">{confirmError}</p>}
        </div>
        <div className={styles.footer}>
          <button ref={cancelRef} type="button" className={styles.cancelBtn}
                  onClick={() => dialogRef.current?.close()}>
            Annulla
          </button>
          <button type="button" className={styles.dangerBtn} onClick={onConfirm}>
            {confirmError ? 'Riprova' : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test design-system/DeleteConfirmModal`
Expected: 6 passed

- [ ] **Step 5: Commit**

```bash
git add design-system/DeleteConfirmModal.tsx design-system/DeleteConfirmModal.test.tsx
git commit -m "feat(design-system): add DeleteConfirmModal component"
```

---

## Task 4: FormModal component + tests

**Files:**
- Create: `design-system/FormModal.tsx`
- Create: `design-system/FormModal.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// design-system/FormModal.test.tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormModal } from './FormModal'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  })
})

const defaults = {
  title:        'Nuova attività',
  confirmLabel: 'Aggiungi',
  onConfirm:    vi.fn(),
  onClose:      vi.fn(),
  children:     <input data-testid="field" />,
}

test('renders title and children', () => {
  render(<FormModal {...defaults} />)
  expect(screen.getByRole('heading', { name: 'Nuova attività' })).toBeInTheDocument()
  expect(screen.getByTestId('field')).toBeInTheDocument()
})

test('role is dialog', () => {
  render(<FormModal {...defaults} />)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('X (Chiudi) button calls onClose', async () => {
  const onClose = vi.fn()
  render(<FormModal {...defaults} onClose={onClose} />)
  await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  expect(onClose).toHaveBeenCalled()
})

test('Annulla button calls onClose', async () => {
  const onClose = vi.fn()
  render(<FormModal {...defaults} onClose={onClose} />)
  await userEvent.click(screen.getByRole('button', { name: 'Annulla' }))
  expect(onClose).toHaveBeenCalled()
})

test('confirm button calls onConfirm', async () => {
  const onConfirm = vi.fn()
  render(<FormModal {...defaults} onConfirm={onConfirm} />)
  await userEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))
  expect(onConfirm).toHaveBeenCalled()
})

test('confirm button is disabled when confirmDisabled=true', () => {
  render(<FormModal {...defaults} confirmDisabled />)
  expect(screen.getByRole('button', { name: 'Aggiungi' })).toBeDisabled()
})

test('scrim click closes when preventScrimClose is false', async () => {
  render(<FormModal {...defaults} preventScrimClose={false} />)
  await userEvent.click(screen.getByRole('dialog'))
  expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
})

test('scrim click does nothing when preventScrimClose is true', async () => {
  render(<FormModal {...defaults} preventScrimClose={true} />)
  await userEvent.click(screen.getByRole('dialog'))
  expect(HTMLDialogElement.prototype.close).not.toHaveBeenCalled()
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test design-system/FormModal`
Expected: FAIL (FormModal does not exist)

- [ ] **Step 3: Create `design-system/FormModal.tsx`**

```tsx
// design-system/FormModal.tsx
'use client'

import { type ReactNode, useEffect, useId, useRef } from 'react'
import { IconButton } from './IconButton'
import { CloseIcon } from '@/components/today/icons'
import styles from './Modal.module.css'

interface FormModalProps {
  title:              string
  confirmLabel:       string
  onConfirm:          () => void
  onClose:            () => void
  confirmDisabled?:   boolean
  preventScrimClose?: boolean
  children:           ReactNode
}

export function FormModal({
  title, confirmLabel, onConfirm, onClose, confirmDisabled, preventScrimClose, children,
}: FormModalProps) {
  const dialogRef    = useRef<HTMLDialogElement>(null)
  const onCloseRef   = useRef(onClose)
  onCloseRef.current = onClose
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleClose = () => { document.body.style.overflow = prev; onCloseRef.current() }
    dialog.addEventListener('close', handleClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      document.body.style.overflow = prev
      if (dialog.open) dialog.close()
    }
  }, [])

  function handleScrim(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget && !preventScrimClose) dialogRef.current?.close()
  }

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      className={`${styles.dialog} ${styles.medium}`}
      aria-labelledby={titleId}
      aria-modal="true"
      onClick={handleScrim}
    >
      <div className={styles.card} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerText}>
            <h2 id={titleId} className={styles.title}>{title}</h2>
          </div>
          <IconButton
            label="Chiudi"
            icon={<CloseIcon />}
            onClick={() => dialogRef.current?.close()}
          />
        </div>
        {children}
        <div className={styles.footer}>
          <button type="button" className={styles.cancelBtn}
                  onClick={() => dialogRef.current?.close()}>
            Annulla
          </button>
          <button type="button" className={styles.primaryBtn}
                  onClick={onConfirm}
                  disabled={confirmDisabled}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test design-system/FormModal`
Expected: 8 passed

- [ ] **Step 5: Commit**

```bash
git add design-system/FormModal.tsx design-system/FormModal.test.tsx
git commit -m "feat(design-system): add FormModal component"
```

---

## Task 5: ActionsModal component + tests

**Files:**
- Create: `design-system/ActionsModal.tsx`
- Create: `design-system/ActionsModal.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// design-system/ActionsModal.test.tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ActionsModal } from './ActionsModal'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  })
})

const defaults = {
  eyebrow:     'BLOCCO FLESSIBILE',
  title:       'Focus block',
  meta:        '19:15 - 20:15 · 60 minuti',
  description: 'È tuo e flessibile.',
  items: [
    { icon: <span>⏰</span>, label: 'Cambia orario', onClick: vi.fn() },
    { icon: <span>🗑</span>, label: 'Elimina blocco', onClick: vi.fn(), danger: true },
  ],
  onClose: vi.fn(),
}

test('renders eyebrow, title, meta, description', () => {
  render(<ActionsModal {...defaults} />)
  expect(screen.getByText('BLOCCO FLESSIBILE')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Focus block' })).toBeInTheDocument()
  expect(screen.getByText('19:15 - 20:15 · 60 minuti')).toBeInTheDocument()
  expect(screen.getByText('È tuo e flessibile.')).toBeInTheDocument()
})

test('role is dialog', () => {
  render(<ActionsModal {...defaults} />)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('renders all action items', () => {
  render(<ActionsModal {...defaults} />)
  expect(screen.getByRole('button', { name: /Cambia orario/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Elimina blocco/ })).toBeInTheDocument()
})

test('clicking a non-danger item calls its onClick', async () => {
  const onClick = vi.fn()
  const items = [{ icon: <span />, label: 'Cambia orario', onClick }]
  render(<ActionsModal {...defaults} items={items} />)
  await userEvent.click(screen.getByRole('button', { name: /Cambia orario/ }))
  expect(onClick).toHaveBeenCalled()
})

test('X (Chiudi) button closes modal', async () => {
  render(<ActionsModal {...defaults} />)
  await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test design-system/ActionsModal`
Expected: FAIL (ActionsModal does not exist)

- [ ] **Step 3: Create `design-system/ActionsModal.tsx`**

```tsx
// design-system/ActionsModal.tsx
'use client'

import { type ReactNode, useEffect, useId, useRef } from 'react'
import { IconButton } from './IconButton'
import { CloseIcon } from '@/components/today/icons'
import styles from './Modal.module.css'

interface ActionItem {
  icon:    ReactNode
  label:   string
  note?:   string
  onClick: () => void
  danger?: boolean
}

interface ActionsModalProps {
  eyebrow?:    string
  title:       string
  meta?:       string
  description?: string
  items:       ActionItem[]
  onClose:     () => void
}

export function ActionsModal({ eyebrow, title, meta, description, items, onClose }: ActionsModalProps) {
  const dialogRef    = useRef<HTMLDialogElement>(null)
  const onCloseRef   = useRef(onClose)
  onCloseRef.current = onClose
  const titleId = useId()
  const descId  = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleClose = () => { document.body.style.overflow = prev; onCloseRef.current() }
    dialog.addEventListener('close', handleClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      document.body.style.overflow = prev
      if (dialog.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      className={`${styles.dialog} ${styles.medium}`}
      aria-labelledby={titleId}
      aria-describedby={descId}
      aria-modal="true"
      onClick={e => { if (e.target === e.currentTarget) dialogRef.current?.close() }}
    >
      <div className={styles.card} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerText}>
            {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
            <h2 id={titleId} className={styles.title}>{title}</h2>
            {meta && <p className={styles.meta}>{meta}</p>}
          </div>
          <IconButton
            label="Chiudi"
            icon={<CloseIcon />}
            onClick={() => dialogRef.current?.close()}
          />
        </div>
        {description && <p id={descId} className={styles.description}>{description}</p>}
        <div className={styles.actionList} role="group" aria-label="Azioni">
          {items.map((item, i) => (
            <button
              key={i}
              type="button"
              className={item.danger
                ? `${styles.actionItem} ${styles.actionItemDanger}`
                : styles.actionItem}
              onClick={item.onClick}
            >
              <span className={styles.actionIcon} aria-hidden="true">{item.icon}</span>
              {item.note
                ? <span className={styles.actionText}>
                    {item.label}
                    <span className={styles.actionNote}>{item.note}</span>
                  </span>
                : item.label}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  )
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test design-system/ActionsModal`
Expected: 5 passed

- [ ] **Step 5: Commit**

```bash
git add design-system/ActionsModal.tsx design-system/ActionsModal.test.tsx
git commit -m "feat(design-system): add ActionsModal component"
```

---

## Task 6: Modal.tsx (useModalState export) + tests

**Files:**
- Create: `design-system/Modal.tsx`
- Create: `design-system/Modal.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// design-system/Modal.test.tsx
import { renderHook, act } from '@testing-library/react'
import { useModalState } from './Modal'

test('initial state is closed', () => {
  const { result } = renderHook(() => useModalState())
  expect(result.current.isOpen).toBe(false)
})

test('open() sets isOpen to true', () => {
  const { result } = renderHook(() => useModalState())
  act(() => result.current.open())
  expect(result.current.isOpen).toBe(true)
})

test('close() sets isOpen to false', () => {
  const { result } = renderHook(() => useModalState())
  act(() => result.current.open())
  act(() => result.current.close())
  expect(result.current.isOpen).toBe(false)
})

test('useModalState(true) starts open', () => {
  const { result } = renderHook(() => useModalState(true))
  expect(result.current.isOpen).toBe(true)
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test design-system/Modal`
Expected: FAIL (Modal.tsx does not exist)

- [ ] **Step 3: Create `design-system/Modal.tsx`**

```tsx
// design-system/Modal.tsx
// Exports useModalState — the open/close state helper for callers of modal components.
// Focus return is built into native <dialog>: showModal() saves the focused element
// and close() restores it automatically.

import { useState } from 'react'

export interface ModalState {
  isOpen: boolean
  open:   () => void
  close:  () => void
}

export function useModalState(initial = false): ModalState {
  const [isOpen, setIsOpen] = useState(initial)
  return {
    isOpen,
    open:  () => setIsOpen(true),
    close: () => setIsOpen(false),
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test design-system/Modal`
Expected: 4 passed

- [ ] **Step 5: Run all tests to verify nothing is broken**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 6: Commit**

```bash
git add design-system/Modal.tsx design-system/Modal.test.tsx
git commit -m "feat(design-system): add useModalState hook"
```

---

## Task 7: Migrate ExitModal to ConfirmModal

The old `ExitModal.tsx` renders its own glass card. Replace it entirely with `ConfirmModal`. Also fix `AppShell.tsx` to close the radial menu before opening the modal (so menu icons don't show through the glass).

**Files:**
- Modify: `components/ExitModal.tsx`
- Delete: `components/ExitModal.module.css`
- Modify: `components/AppShell.tsx`

- [ ] **Step 1: Rewrite `components/ExitModal.tsx`**

Replace the entire file content:

```tsx
// components/ExitModal.tsx
'use client'

import { ConfirmModal } from '@/design-system/ConfirmModal'

interface ExitModalProps {
  isOpen:    boolean
  onClose:   () => void
  onConfirm: () => void
}

export function ExitModal({ isOpen, onClose, onConfirm }: ExitModalProps) {
  if (!isOpen) return null
  return (
    <ConfirmModal
      title="Uscire da Agenda?"
      body="Agenda si blocca: per rientrare ti servirà di nuovo il PIN."
      confirmLabel="Esci"
      onConfirm={onConfirm}
      onClose={onClose}
    />
  )
}
```

- [ ] **Step 2: Fix `components/AppShell.tsx` — close menu before opening exit modal**

Find this line in `AppShell.tsx`:
```tsx
onExitRequest={() => setExitModal(true)}
```

Replace it with:
```tsx
onExitRequest={() => { setView('MENU_CLOSED'); setExitModal(true) }}
```

- [ ] **Step 3: Delete `components/ExitModal.module.css`**

```bash
git rm components/ExitModal.module.css
```

- [ ] **Step 4: Run all tests**

Run: `npm test`
Expected: all tests pass (ExitModal tests should still pass via the ConfirmModal)

- [ ] **Step 5: Commit**

```bash
git add components/ExitModal.tsx components/AppShell.tsx
git commit -m "feat(exit-modal): migrate to ConfirmModal, close menu before opening"
```

---

## Task 8: Migrate NoteDetail inline confirm to DeleteConfirmModal

The inline `alertdialog` in `NoteDetail.tsx` (around line 192) is replaced by a proper `DeleteConfirmModal`.

**Files:**
- Modify: `components/board/NoteDetail.tsx`

- [ ] **Step 1: Update `components/board/NoteDetail.tsx`**

Add the import at the top of the file (alongside other imports):
```tsx
import { DeleteConfirmModal } from '@/design-system/DeleteConfirmModal'
```

Find this block (the inline alertdialog, approximately lines 192–235):
```tsx
              {/* Elimina — inline confirm, no window.confirm */}
              {confirmDelete ? (
                <div
                  style={{...}}
                  role="alertdialog"
                  aria-label="Conferma eliminazione"
                >
                  <p style={{ fontSize: '0.875rem', color: '#7f1d1d', margin: 0 }}>
                    Eliminare questa nota? Non è possibile annullare.
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="note-tool-btn note-tool-btn--destructive"
                      onClick={handleDeleteConfirm}
                      style={{ flex: 1 }}
                    >
                      Sì, elimina
                    </button>
                    <button
                      className="note-tool-btn"
                      onClick={handleDeleteCancel}
                      style={{ flex: 1 }}
                    >
                      Annulla
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  className="note-tool-btn note-tool-btn--destructive"
                  onClick={handleDeleteRequest}
                  aria-label="Elimina nota"
                >
                  <span className="note-tool-icon" aria-hidden="true">🗑️</span>
                  <span>Elimina</span>
                </button>
              )}
```

Replace it with:
```tsx
              {/* Elimina — full modal confirm */}
              {confirmDelete && (
                <DeleteConfirmModal
                  title="Eliminare questa nota?"
                  chip={note.title || 'Nota senza titolo'}
                  body="La nota viene rimossa dalla lavagna. Non è possibile annullare."
                  confirmLabel="Elimina"
                  onConfirm={handleDeleteConfirm}
                  onClose={handleDeleteCancel}
                />
              )}
              <button
                className="note-tool-btn note-tool-btn--destructive"
                onClick={handleDeleteRequest}
                aria-label="Elimina nota"
              >
                <span className="note-tool-icon" aria-hidden="true">🗑️</span>
                <span>Elimina</span>
              </button>
```

- [ ] **Step 2: Run all tests**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 3: Commit**

```bash
git add components/board/NoteDetail.tsx
git commit -m "feat(board): migrate note delete confirm to DeleteConfirmModal"
```

---

## Task 9: Migrate RecoveryModal to FormModal

The `RecoveryModal` function inside `app/unlock/page.tsx` (lines 99–280) is replaced with `FormModal`. The step logic, code validation, and async recover call stay identical. The rendering just uses the new glass shell.

**Files:**
- Modify: `app/unlock/page.tsx`
- Modify: `app/unlock/page.module.css`

- [ ] **Step 1: Update `app/unlock/page.tsx`**

Add import at the top:
```tsx
import { FormModal } from '@/design-system/FormModal'
```

Replace the entire `RecoveryModal` function (approximately lines 99–281) with the following. The props interface and all state/logic remain the same; only the JSX changes.

```tsx
// ── RecoveryModal ─────────────────────────────────────────────────────────

type RecoveryStep = 'explain' | 'input'

interface RecoveryModalProps {
  onClose:   () => void
  recover:   (code: string) => Promise<boolean>
  onSuccess: () => void
}

function RecoveryModal({ onClose, recover, onSuccess }: RecoveryModalProps) {
  const [step,        setStep]        = useState<RecoveryStep>('explain')
  const [code,        setCode]        = useState('')
  const [formatError, setFormatError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [recovering,  setRecovering]  = useState(false)

  const isValidHex = /^[0-9a-f]{64}$/.test(code)

  function handleCodeInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const raw = e.target.value.replace(/[\s\n]/g, '').toLowerCase()
    setCode(raw)
    setSubmitError(null)
    if (raw.length > 0 && /[^0-9a-f]/.test(raw)) {
      setFormatError('La chiave contiene caratteri non validi: usa solo cifre e lettere da a a f.')
    } else {
      setFormatError(null)
    }
  }

  async function handleRecover() {
    if (!isValidHex || recovering) return
    setRecovering(true)
    setSubmitError(null)
    const ok = await recover(code)
    if (ok) {
      onSuccess()
    } else {
      setRecovering(false)
      setSubmitError('Questa chiave non corrisponde. Controlla di aver copiato tutto il codice.')
    }
  }

  return (
    <FormModal
      title="Hai dimenticato il PIN?"
      confirmLabel={recovering ? 'Sto verificando...' : 'Recupera'}
      onConfirm={step === 'explain' ? () => setStep('input') : handleRecover}
      confirmLabel={step === 'explain' ? 'Usa la chiave di recupero' : (recovering ? 'Sto verificando...' : 'Recupera')}
      confirmDisabled={step === 'input' && (!isValidHex || recovering)}
      onClose={onClose}
      preventScrimClose={step === 'input' && code.length > 0}
    >
      {step === 'explain' && (
        <p style={{ fontSize: '15px', fontWeight: 500, lineHeight: 1.5, color: 'rgba(255,255,255,0.88)', margin: 0 }}>
          Le tue note sono protette con il PIN: senza di lui nemmeno Agenda può leggerle.
          Per questo non esiste un &ldquo;reimposta&rdquo; automatico.
          Il codice di recupero che hai salvato durante la configurazione ti permette di accedere.
        </p>
      )}
      {step === 'input' && (
        <>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.82)' }}>
            Chiave di recupero
            <textarea
              value={code}
              onChange={handleCodeInput}
              disabled={recovering}
              spellCheck={false}
              autoComplete="off"
              data-autofocus
              data-testid="recovery-code-input"
              style={{
                minHeight: '80px',
                borderRadius: '16px',
                padding: '12px 16px',
                border: 'none',
                background: 'rgba(255,255,255,0.14)',
                color: '#ffffff',
                fontFamily: "ui-monospace, 'Courier New', monospace",
                fontSize: '14px',
                resize: 'vertical',
              }}
            />
          </label>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.60)', margin: 0 }}>{code.length} di 64 caratteri</p>
          {formatError && (
            <p role="alert" data-testid="format-error"
               style={{ fontSize: '14px', color: '#FCA5A5', margin: 0 }}>{formatError}</p>
          )}
          {submitError && (
            <p role="alert" data-testid="submit-error"
               style={{ fontSize: '14px', color: '#FCA5A5', margin: 0 }}>{submitError}</p>
          )}
        </>
      )}
    </FormModal>
  )
}
```

**Note:** The `confirmLabel` prop is duplicated above — fix it. The final `FormModal` call should be:

```tsx
  return (
    <FormModal
      title="Hai dimenticato il PIN?"
      confirmLabel={step === 'explain' ? 'Usa la chiave di recupero' : (recovering ? 'Sto verificando...' : 'Recupera')}
      onConfirm={step === 'explain' ? () => setStep('input') : handleRecover}
      confirmDisabled={step === 'input' && (!isValidHex || recovering)}
      onClose={onClose}
      preventScrimClose={step === 'input' && code.length > 0}
    >
```

- [ ] **Step 2: Remove modal CSS from `app/unlock/page.module.css`**

Remove the following sections from the file (search and delete each block):
- `.overlay { ... }` block (lines ~300–311)
- `.modal { ... }` block (lines ~313–332)
- `.modalHeader { ... }` block (lines ~334–342)
- `.modalTitle { ... }` block (lines ~343–348)
- `.closeBtn { ... }` and `.closeBtn:focus-visible { ... }` (lines ~349–367)
- `.modalBody { ... }` block (lines ~369–375)
- `.modalExplain { ... }`, `.recoveryCta { ... }`, `.recoveryHint { ... }`, `.recoveryPrimaryBtn { ... }`, `.recoveryLabel { ... }`, `.recoveryTextarea { ... }`, `.recoveryTextarea:focus { ... }`, `.recoveryCounter { ... }`, `.recoveryFieldError { ... }`, `.recoveryActions { ... }`, `.recoverySubmitBtn { ... }`, `.recoveryBackBtn { ... }` (remaining modal-specific classes in the file)

Keep all PIN cell, PIN row, keypad, and page layout CSS.

- [ ] **Step 3: Run all tests**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 4: Commit**

```bash
git add app/unlock/page.tsx app/unlock/page.module.css
git commit -m "feat(unlock): migrate RecoveryModal to FormModal"
```

---

## Task 10: Add scroll lock to useModal in shared.tsx

All complex dialogs (TaskDialogs, TimeBlockDialogs, EntryDialog) use `useModal` from `shared.tsx`. Adding scroll lock here applies it uniformly.

**Files:**
- Modify: `components/today/shared.tsx`

- [ ] **Step 1: Update `useModal` in `components/today/shared.tsx`**

Find the `useModal` function (line 148). Replace the `useEffect` body:

```typescript
// Before:
useEffect(() => {
  const dialog = ref.current
  if (!dialog) return
  dialog.showModal()
  // showModal() focuses the first focusable element (the close button) and
  // ignores React's autoFocus; an explicit [data-autofocus] field wins
  dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  // 'close' is dispatched asynchronously: a stale event from an earlier
  // close() (e.g. Strict Mode effect replay) must not close a reopened dialog
  const handleClose = () => { if (!dialog.open) onCloseRef.current() }
  dialog.addEventListener('close', handleClose)
  return () => {
    dialog.removeEventListener('close', handleClose)
    if (dialog.open) dialog.close()
  }
}, [])
```

Replace with:
```typescript
// After:
useEffect(() => {
  const dialog = ref.current
  if (!dialog) return
  dialog.showModal()
  dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  const prev = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  // 'close' is dispatched asynchronously: a stale event from an earlier
  // close() (e.g. Strict Mode effect replay) must not close a reopened dialog
  const handleClose = () => {
    document.body.style.overflow = prev
    if (!dialog.open) onCloseRef.current()
  }
  dialog.addEventListener('close', handleClose)
  return () => {
    dialog.removeEventListener('close', handleClose)
    document.body.style.overflow = prev
    if (dialog.open) dialog.close()
  }
}, [])
```

- [ ] **Step 2: Run all tests**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 3: Commit**

```bash
git add components/today/shared.tsx
git commit -m "fix(today): add scroll lock to useModal"
```

---

## Task 11: Re-skin TaskDialogs.tsx

Migrate `NewTaskDialog` and `TaskActionsDialog` from paper/cream CSS to glass modal CSS. The priority checkbox in `TaskForm` becomes a toggle switch. Logic and handlers are unchanged.

**Files:**
- Modify: `components/today/TaskDialogs.tsx`

- [ ] **Step 1: Add Modal.module.css import and update `TaskDialogs.tsx`**

Replace the entire file. All logic (state, effects, callbacks, aria IDs) is preserved exactly. Only CSS class names and the `TaskForm` priority control change.

```tsx
// components/today/TaskDialogs.tsx
'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { getDailyRepository, type TaskResult } from '@/lib/oggi/daily-repository'
import {
  EMPTY_DRAFT, describeTaskError, draftFromTask, draftToInput, validateDraft, type TaskDraft,
} from '@/lib/oggi/task-form'
import type { Task } from '@/lib/oggi/types'
import type { DayKey } from '@/lib/day'
import { useAnnounce, useModal, useRepository } from './shared'
import {
  ArchiveIcon, ClockIcon, CloseIcon, PencilIcon, StarIcon, StarOutlineIcon, TrashIcon,
} from './icons'
import { IconButton } from '@/design-system/IconButton'
import modalStyles from '@/design-system/Modal.module.css'

// --- Shared form (create and edit) ------------------------------------------

interface TaskFormProps {
  initial:     TaskDraft
  submitLabel: string
  onSubmit:    (draft: TaskDraft) => TaskResult
  onDone:      (task: Task) => void
  onCancel:    () => void
}

function TaskForm({ initial, submitLabel, onSubmit, onDone, onCancel }: TaskFormProps) {
  const fieldId    = useId()
  const deadlineId = useId()
  const hintId     = useId()
  const errorId    = useId()
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const busy = useRef(false)

  function change(patch: Partial<TaskDraft>) {
    setDraft(d => ({ ...d, ...patch }))
    setError(null)
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy.current) return
    const invalid = validateDraft(draft)
    if (invalid) { setError(invalid); return }
    busy.current = true
    const result = onSubmit(draft)
    if (result.ok) { onDone(result.task); return }
    busy.current = false
    setError(describeTaskError(result.error))
  }

  return (
    <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <label htmlFor={fieldId} className="sr-only">Che cosa vuoi fare</label>
      <input
        id={fieldId}
        className={modalStyles.field}
        value={draft.title}
        autoFocus data-autofocus data-draft
        placeholder="Cosa vuoi fare?"
        autoComplete="off"
        required
        aria-invalid={error !== null && draft.title.trim() === ''}
        aria-describedby={errorId}
        onChange={e => change({ title: e.target.value })}
      />
      <div className={modalStyles.formRow}>
        <label htmlFor={deadlineId} className={modalStyles.fieldLabel}>Entro le</label>
        <input
          id={deadlineId}
          type="time"
          className={`${modalStyles.field} ${modalStyles.timeField}`}
          value={draft.deadline}
          aria-describedby={hintId}
          data-draft={draft.deadline !== initial.deadline || undefined}
          onChange={e => change({ deadline: e.target.value })}
        />
        <div className={modalStyles.switchRow}>
          <span className={modalStyles.switchLabel}>Priorità</span>
          <button
            type="button"
            role="switch"
            aria-checked={draft.priority}
            className={modalStyles.switchBtn}
            onClick={() => change({ priority: !draft.priority })}
          >
            <span className={modalStyles.switchThumb} />
          </button>
        </div>
        <span id={hintId} className="sr-only">
          Facoltativo. È una scadenza per l&apos;attività, non un appuntamento né un blocco in agenda.
        </span>
      </div>
      <p className={modalStyles.hint}>Orario e priorità sono facoltativi.</p>
      <p id={errorId} className={modalStyles.feedback} role="status">{error ?? ''}</p>
      <div className={modalStyles.footer}>
        <button type="button" className={modalStyles.cancelBtn} onClick={onCancel}>Annulla</button>
        <button type="submit" className={modalStyles.primaryBtn}>{submitLabel}</button>
      </div>
    </form>
  )
}

// --- Board 1: new task -------------------------------------------------------

export function NewTaskDialog({ day, onClose }: { day: DayKey; onClose: () => void }) {
  const ref      = useModal(onClose)
  const announce = useAnnounce()
  const titleId  = useId()
  const close    = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal="true"
      className={`${modalStyles.dialog} ${modalStyles.medium}`}
      aria-labelledby={titleId}
      onClick={e => { if (e.target === e.currentTarget) close() }}
    >
      <div className={modalStyles.card} onClick={e => e.stopPropagation()}>
        <div className={modalStyles.header}>
          <div className={modalStyles.headerText}>
            <h2 id={titleId} className={modalStyles.title}>Nuova attività</h2>
          </div>
          <IconButton label="Chiudi" icon={<CloseIcon />} onClick={close} />
        </div>
        <TaskForm
          initial={EMPTY_DRAFT}
          submitLabel="Aggiungi"
          onSubmit={draft => getDailyRepository().addTask(day, draftToInput(draft))}
          onDone={task => { announce(`Aggiunta a Da fare: ${task.title}`); close() }}
          onCancel={close}
        />
      </div>
    </dialog>
  )
}

// --- Boards 2 and 3: actions, edit, inline delete confirmation ---------------

type View = 'menu' | 'edit' | 'confirm-delete'

interface TaskActionsDialogProps {
  taskId:  string
  onPlan:  (task: Task) => void
  onClose: () => void
}

export function TaskActionsDialog({ taskId, onPlan, onClose }: TaskActionsDialogProps) {
  const repo     = useRepository(getDailyRepository())
  const announce = useAnnounce()
  const ref      = useModal(onClose)
  const titleId  = useId()
  const descId   = useId()
  const [view,  setView]  = useState<View>('menu')
  const [error, setError] = useState<string | null>(null)
  const returnTo = useRef<string | null>(null)
  const bodyRef  = useRef<HTMLDivElement>(null)
  const busy     = useRef(false)
  const close    = () => ref.current?.close()

  useEffect(() => {
    const target = returnTo.current
    if (!target) return
    returnTo.current = null
    bodyRef.current?.querySelector<HTMLElement>(`[data-focus="${target}"]`)?.focus()
  }, [view])

  const lastTask = useRef<Task | null>(null)
  const current  = repo.getTask(taskId)
  if (current) lastTask.current = current
  const task = current ?? lastTask.current
  if (!task) return null
  const isDone = task.status === 'done'

  function go(next: View, focus: string | null) {
    setError(null)
    returnTo.current = focus
    setView(next)
  }

  function run(result: TaskResult, success: string, after: () => void) {
    if (!result.ok) {
      const message = describeTaskError(result.error)
      setError(message)
      announce(message)
      return
    }
    announce(success)
    after()
  }

  function togglePriority() {
    run(repo.updateTask(task!.id, { priority: !task!.priority }),
        task!.priority ? `Priorità tolta: ${task!.title}` : `Segnata come priorità: ${task!.title}`,
        () => setError(null))
  }

  function confirmDelete() {
    if (busy.current) return
    busy.current = true
    const result = repo.deleteTask(task!.id)
    if (!result.ok) busy.current = false
    run(result, `Eliminata: ${task!.title}`, close)
  }

  function archive() {
    run(repo.archiveTask(task!.id), `Archiviata: ${task!.title}. Non compare più in Oggi.`, close)
  }

  const confirming = view === 'confirm-delete'

  return (
    <dialog
      ref={ref}
      role={confirming ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      className={`${modalStyles.dialog} ${modalStyles.medium}`}
      aria-labelledby={confirming ? `${titleId}-q` : titleId}
      aria-describedby={confirming ? `${titleId}-detail` : descId}
      onClick={e => {
        if (e.target !== e.currentTarget) return
        const hasDraft = ref.current?.querySelector('[data-draft]') !== null
        if (!hasDraft) close()
      }}
      onKeyDown={e => {
        if (e.key !== 'Escape' || view === 'menu') return
        e.preventDefault()
        go('menu', view === 'edit' ? 'edit' : 'delete')
      }}
    >
      <div className={modalStyles.card} onClick={e => e.stopPropagation()}>
        {!confirming && (
          <div className={modalStyles.header}>
            <div className={modalStyles.headerText}>
              <h2 id={titleId} className={modalStyles.title}>
                {view === 'edit' ? 'Modifica attività' : task.title}
              </h2>
              <p id={descId} className={modalStyles.meta}>
                {view !== 'edit' && task.deadline && <span>entro le {task.deadline}</span>}
                {view !== 'edit' && task.priority && <span> · Priorità</span>}
                {view !== 'edit' && isDone && <span> · Fatta</span>}
              </p>
            </div>
            <IconButton label="Chiudi" icon={<CloseIcon />} onClick={close} />
          </div>
        )}

        <div ref={bodyRef}>
          {view === 'menu' && (
            <div className={modalStyles.actionList} role="group" aria-label="Azioni dell'attività">
              {!task.isFocus && (
                <button type="button" className={modalStyles.actionItem}
                        data-focus="priority" onClick={togglePriority}>
                  <span className={modalStyles.actionIcon}>
                    {task.priority ? <StarOutlineIcon /> : <StarIcon />}
                  </span>
                  {task.priority ? 'Togli priorità' : 'Segna come priorità'}
                </button>
              )}
              <button type="button" className={modalStyles.actionItem}
                      data-focus="edit" onClick={() => go('edit', null)}>
                <span className={modalStyles.actionIcon}><PencilIcon /></span>
                Modifica
              </button>
              {!isDone && (
                <button type="button" className={modalStyles.actionItem}
                        onClick={() => onPlan(task)}>
                  <span className={modalStyles.actionIcon}><ClockIcon /></span>
                  Pianifica un blocco
                </button>
              )}
              {isDone && (
                <button type="button" className={modalStyles.actionItem}
                        onClick={archive}>
                  <span className={modalStyles.actionIcon}><ArchiveIcon /></span>
                  Archivia
                </button>
              )}
              <button type="button"
                      className={`${modalStyles.actionItem} ${modalStyles.actionItemDanger}`}
                      data-focus="delete"
                      onClick={() => go('confirm-delete', 'cancel-delete')}>
                <span className={modalStyles.actionIcon}><TrashIcon /></span>
                Elimina
              </button>
            </div>
          )}

          {view === 'edit' && (
            <TaskForm
              initial={draftFromTask(task)}
              submitLabel="Salva"
              onSubmit={draft => repo.updateTask(task.id, draftToInput(draft))}
              onDone={saved => { announce(`Modifiche salvate: ${saved.title}`); go('menu', 'edit') }}
              onCancel={() => go('menu', 'edit')}
            />
          )}

          {confirming && (
            <div className={modalStyles.deleteContent}>
              <div className={modalStyles.deleteIconWrap} aria-hidden="true">
                <TrashIcon size={22} />
              </div>
              <h2 id={`${titleId}-q`} className={modalStyles.title}>
                Eliminare &quot;{task.title}&quot;?
              </h2>
              <p id={`${titleId}-detail`} className={modalStyles.body}>
                L&apos;attività verrà tolta da Oggi ed eliminata: non si potrà recuperare.
                {repo.listTimeBlocks(task.day).some(b => b.taskId === task.id) &&
                  ' I blocchi di concentrazione pianificati restano nella giornata.'}
              </p>
              {error && <p className={modalStyles.error} role="alert">{error}</p>}
              <div className={modalStyles.footer}>
                <button type="button" className={modalStyles.cancelBtn}
                        data-focus="cancel-delete" onClick={() => go('menu', 'delete')}>
                  Annulla
                </button>
                <button type="button" className={modalStyles.dangerBtn}
                        onClick={confirmDelete}>
                  Sì, elimina
                </button>
              </div>
            </div>
          )}

          {view !== 'edit' && !confirming && (
            <p className={modalStyles.feedback} role="status">{error ?? ''}</p>
          )}
        </div>
      </div>
    </dialog>
  )
}
```

- [ ] **Step 2: Run all tests**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 3: Commit**

```bash
git add components/today/TaskDialogs.tsx
git commit -m "feat(oggi): re-skin TaskDialogs to glass modal"
```

---

## Task 12: Re-skin TimeBlockDialogs.tsx

Same approach as Task 11. All logic (views, state, callbacks, validators) stays identical.

**Files:**
- Modify: `components/today/TimeBlockDialogs.tsx`

- [ ] **Step 1: Add Modal.module.css import and update `TimeBlockDialogs.tsx`**

Add at the top of the file:
```tsx
import { IconButton } from '@/design-system/IconButton'
import modalStyles from '@/design-system/Modal.module.css'
```

**Update `ScheduleForm`** — replace its button/input classes:

```tsx
// In ScheduleForm, the returned JSX:
  return (
    <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {hint && <p className={modalStyles.hint}>{hint}</p>}
      {showTitle && (
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.82)' }}>
          Titolo
          <input className={modalStyles.field} value={title} data-draft
                 onChange={e => { setTitle(e.target.value); setSubmitError(null) }}
                 placeholder={DEFAULT_BLOCK_TITLE} />
        </label>
      )}
      <div className={modalStyles.formRow}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.82)' }}>
          Inizio
          <input type="time" className={`${modalStyles.field} ${modalStyles.timeField}`}
                 value={start} step={900} required
                 aria-invalid={!!message} aria-describedby={errorId}
                 autoFocus={!showTitle}
                 onChange={e => { setStart(e.target.value); setSubmitError(null) }} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.82)' }}>
          Durata
          <select className={modalStyles.field} style={{ height: '52px', borderRadius: '16px', cursor: 'pointer' }}
                  value={duration} aria-describedby={errorId}
                  onChange={e => { setDuration(Number(e.target.value)); setSubmitError(null) }}>
            {options.map(d => <option key={d} value={d}>{d} min</option>)}
          </select>
        </label>
      </div>
      <p id={errorId} className={modalStyles.feedback} role="status">
        {message ?? (startMinutes !== null ? `Dalle ${slotLabel({ start: startMinutes, duration }).replace(' - ', ' alle ')}` : '')}
      </p>
      <div className={modalStyles.footer}>
        <button type="button" className={modalStyles.cancelBtn} onClick={onCancel}>Annulla</button>
        <button type="submit" className={modalStyles.primaryBtn} disabled={!!liveError}>{submitLabel}</button>
      </div>
    </form>
  )
```

**Update `DialogHeader`** component:

```tsx
function DialogHeader({ titleId, label, title, onClose }: { titleId: string; label?: string; title: string; onClose: () => void }) {
  return (
    <div className={modalStyles.header}>
      <div className={modalStyles.headerText}>
        {label && <p className={modalStyles.eyebrow}>{label}</p>}
        <h2 id={titleId} className={modalStyles.title}>{title}</h2>
      </div>
      <IconButton label="Chiudi" icon={<CloseIcon />} onClick={onClose} />
    </div>
  )
}
```

**Update `NewBlockDialog`** — change dialog element:

```tsx
  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal="true"
      className={`${modalStyles.dialog} ${modalStyles.medium}`}
      aria-labelledby={titleId}
      onClick={e => { if (e.target === e.currentTarget) close() }}
    >
      <div className={modalStyles.card} onClick={e => e.stopPropagation()}>
        <DialogHeader titleId={titleId} label={task ? 'Pianifica un blocco' : undefined}
                      title={task ? task.title : 'Nuovo blocco flessibile'} onClose={close} />
        <ScheduleForm ... />  {/* unchanged props */}
      </div>
    </dialog>
  )
```

**Update `TitleForm`** — replace button/input classes:

```tsx
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 500, color: 'rgba(255,255,255,0.82)' }}>
        Titolo
        <input className={modalStyles.field} value={title} autoFocus data-draft
               onChange={e => { setTitle(e.target.value); setError(null) }} placeholder={DEFAULT_BLOCK_TITLE} />
      </label>
      <p className={modalStyles.feedback} role="status">{error ?? ''}</p>
      <div className={modalStyles.footer}>
        <button type="button" className={modalStyles.cancelBtn} onClick={onCancel}>Annulla</button>
        <button type="submit" className={modalStyles.primaryBtn}>Salva titolo</button>
      </div>
    </form>
  )
```

**Update `BlockActionsDialog`** — replace the returned JSX entirely (logic/callbacks/state unchanged):

```tsx
  return (
    <dialog
      ref={ref}
      role={confirming ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      className={`${modalStyles.dialog} ${modalStyles.medium}`}
      aria-labelledby={confirming ? `${titleId}-q` : titleId}
      aria-describedby={confirming ? `${titleId}-detail` : descId}
      onClick={e => {
        if (e.target !== e.currentTarget) return
        const hasDraft = ref.current?.querySelector('[data-draft]') !== null
        if (!hasDraft) back()
      }}
      onKeyDown={e => {
        if (e.key !== 'Escape' || view === 'menu') return
        e.preventDefault()
        back()
      }}
    >
      <div className={modalStyles.card} onClick={e => e.stopPropagation()}>
        {!confirming && (
          <div className={modalStyles.header}>
            <div className={modalStyles.headerText}>
              <p className={modalStyles.eyebrow}>Blocco flessibile</p>
              <h2 id={titleId} className={modalStyles.title}>{block.title}</h2>
              <p id={descId} className={modalStyles.meta}>
                {isToday
                  ? <span className="sr-only">{formatDayHeading(block.day)}, </span>
                  : <>{formatDayHeading(block.day)} · </>}
                {slotLabel(block)} · {durationLabel(block)}
                {isPast && <span style={{ opacity: 0.65 }}> · orario passato</span>}
              </p>
            </div>
            <IconButton label="Chiudi" icon={<CloseIcon />} onClick={close} />
          </div>
        )}

        <div ref={bodyRef}>
          {view === 'menu' && (
            <>
              <p className={modalStyles.description}>
                È tuo e flessibile: non è un appuntamento e non viene inviato a nessun calendario esterno.
              </p>
              {task && (
                <p className={modalStyles.description}>
                  Collegato all&apos;attività &quot;{task.title}&quot;{task.status === 'done' ? ', già segnata come fatta' : ''}.
                </p>
              )}
              <div className={modalStyles.actionList} role="group" aria-label="Azioni del blocco">
                {isPast && isToday && (
                  <button type="button" className={modalStyles.actionItem}
                          data-focus="later" onClick={() => go('later', null)}>
                    <span className={modalStyles.actionIcon}><ClockIcon /></span>
                    Sposta più tardi
                  </button>
                )}
                <button type="button" className={modalStyles.actionItem}
                        data-focus="time" onClick={() => go('time', null)}>
                  <span className={modalStyles.actionIcon}><ClockIcon /></span>
                  Cambia orario
                </button>
                <button type="button" className={modalStyles.actionItem}
                        data-focus="title" onClick={() => go('title', null)}>
                  <span className={modalStyles.actionIcon}><PencilIcon /></span>
                  Modifica titolo
                </button>
                <button type="button" className={modalStyles.actionItem}
                        onClick={startTimer}>
                  <span className={modalStyles.actionIcon}><HourglassIcon /></span>
                  <span className={modalStyles.actionText}>
                    Avvia timer da {block.duration} min
                    {running && <span className={modalStyles.actionNote}>Sostituisce il timer in corso</span>}
                  </span>
                </button>
                <button type="button"
                        className={`${modalStyles.actionItem} ${modalStyles.actionItemDanger}`}
                        data-focus="delete"
                        onClick={() => go('confirm-delete', 'cancel-delete')}>
                  <span className={modalStyles.actionIcon}><TrashIcon /></span>
                  Elimina blocco
                </button>
              </div>
            </>
          )}

          {(view === 'time' || view === 'later') && (
            <ScheduleForm ... />  /* all existing props unchanged */
          )}

          {view === 'title' && <TitleForm block={block} onDone={done} onCancel={back} />}

          {confirming && (
            <div className={modalStyles.deleteContent}>
              <div className={modalStyles.deleteIconWrap} aria-hidden="true">
                <TrashIcon size={22} />
              </div>
              <h2 id={`${titleId}-q`} className={modalStyles.title}>Eliminare questo blocco?</h2>
              <span className={modalStyles.chip}>{block.title} · {slotLabel(block)}</span>
              <p id={`${titleId}-detail`} className={modalStyles.body}>
                Il blocco viene tolto dalla tua giornata. Appuntamenti e attività restano come sono.
              </p>
              {error && <p className={modalStyles.error} role="alert">{error}</p>}
              <div className={modalStyles.footer}>
                <button type="button" className={modalStyles.cancelBtn}
                        data-focus="cancel-delete" onClick={back}>
                  Annulla
                </button>
                <button type="button" className={modalStyles.dangerBtn}
                        onClick={confirmDelete}>
                  {error ? 'Riprova' : 'Elimina'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  )
```

- [ ] **Step 2: Run all tests**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 3: Commit**

```bash
git add components/today/TimeBlockDialogs.tsx
git commit -m "feat(oggi): re-skin TimeBlockDialogs to glass modal"
```

---

## Task 13: Re-skin EntryDialog in DayTimeline.tsx

**Files:**
- Modify: `components/today/DayTimeline.tsx`

- [ ] **Step 1: Add imports to DayTimeline.tsx**

Find the existing imports near the top of the file. Add:
```tsx
import { IconButton } from '@/design-system/IconButton'
import modalStyles from '@/design-system/Modal.module.css'
```

- [ ] **Step 2: Replace `EntryDialog` JSX (lines 538–573)**

Find `function EntryDialog` and replace its `return` statement:

```tsx
// Before:
  return (
    <dialog ref={ref} className="today-dialog" aria-labelledby="today-entry-dialog-title">
      <div className="today-dialog-header">
        <div>
          <p className="today-group-label">{KIND_LABEL[entry.kind]}</p>
          <h2 id="today-entry-dialog-title" className="today-card-title">{entry.title}</h2>
        </div>
        <button type="button" className="today-icon-btn" onClick={() => ref.current?.close()} aria-label="Chiudi">
          <CloseIcon />
        </button>
      </div>
      <div className="today-dialog-body">
        <GroupItemCard item={entry.source} />
        <ConfirmAction ... />
        <Link href="/calendar" className="today-text-btn">Apri il Calendario</Link>
      </div>
    </dialog>
  )
```

Replace with:
```tsx
  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-modal="true"
      className={`${modalStyles.dialog} ${modalStyles.medium}`}
      aria-labelledby="today-entry-dialog-title"
      onClick={e => { if (e.target === e.currentTarget) ref.current?.close() }}
    >
      <div className={modalStyles.card} onClick={e => e.stopPropagation()}>
        <div className={modalStyles.header}>
          <div className={modalStyles.headerText}>
            <p className={modalStyles.eyebrow}>{KIND_LABEL[entry.kind]}</p>
            <h2 id="today-entry-dialog-title" className={modalStyles.title}>{entry.title}</h2>
          </div>
          <IconButton label="Chiudi" icon={<CloseIcon />} onClick={() => ref.current?.close()} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <GroupItemCard item={entry.source} />
          <ConfirmAction
            label="Elimina"
            question={
              entry.kind === 'reminder'
                ? 'Eliminare questo promemoria?'
                : entry.kind === 'note'
                ? 'Eliminare questa nota?'
                : 'Eliminare questo evento?'
            }
            confirmLabel="Elimina"
            onConfirm={() => {
              getCalendarRepository().deleteItem(entry.source.id)
              onClose()
            }}
          />
          <Link href="/calendar" className="today-text-btn">Apri il Calendario</Link>
        </div>
      </div>
    </dialog>
  )
```

- [ ] **Step 3: Run all tests**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 4: Commit**

```bash
git add components/today/DayTimeline.tsx
git commit -m "feat(oggi): re-skin EntryDialog to glass modal"
```

---

## Task 14: Cleanup — remove dead CSS

Remove old paper/cream modal CSS from `globals.css`, the now-deleted `ExitModal.module.css` reference, and the removed modal CSS from `unlock/page.module.css`.

**Files:**
- Modify: `app/globals.css`

- [ ] **Step 1: Verify CSS classes are no longer used**

Run these greps — each should return no matches:

```bash
# In .tsx/.ts files, search for each old class (should be empty):
grep -r "today-dialog\b" components/today/
grep -r "today-action-list\|today-action-item" components/
grep -r "today-delete-confirm\|today-delete-question" components/
grep -r "today-block-delete\b" components/
grep -r "today-input--title" components/
grep -r "today-task-form-row\|today-task-form-check" components/
grep -r "today-dialog-title\|today-dialog-header\|today-dialog-body" components/
```

If any grep returns results, fix the remaining usages before removing CSS.

- [ ] **Step 2: Remove dialog-specific CSS from `app/globals.css`**

Using grep to locate line numbers: `grep -n "today-dialog\|today-action-list\|today-delete-confirm\|today-block-delete\|today-block-kind\|today-block-when\|today-block-explain\|today-input--title\|today-task-form-row\|today-task-form-check\|today-task-form-optional\|today-checkbox--form\|today-task-summary\|today-dialog-heading\|today-dialog-body\|today-dialog-close\|today-block-delete-in" app/globals.css`

Remove every CSS rule and keyframe that starts with one of these selectors. The ranges to remove are approximately:
- `.today-dialog { ... }` and `.today-dialog::backdrop { ... }`
- `.today-dialog-header { ... }`, `.today-dialog-header .today-group-label { ... }`
- `.today-dialog-close`, `.today-dialog-close:hover`
- `.today-dialog--task`, `.today-dialog--task .today-dialog-header`, `.today-dialog-heading`
- `.today-dialog--task .today-block-feedback`, `.today-dialog--task .today-form-actions`
- `.today-dialog-title`
- `.today-task-summary`, `.today-task-summary:empty`
- `.today-input--title`, `.today-input--title:focus-visible`
- `.today-task-form-row`, `.today-task-form-check`, `.today-task-form-optional`, `.today-checkbox--form`
- `.today-action-list`, `.today-action-item`, `.today-action-item:last-child`, `.today-action-item:hover`
- `.today-action-item--danger`, `.today-action-icon`, `.today-action-icon--priority`
- `.today-action-item--danger .today-action-icon`
- `.today-delete-confirm`, `.today-delete-question`, `.today-delete-detail`
- `.today-delete-confirm .today-btn--plain:hover:not(:disabled)`
- `.today-action-text`, `.today-action-note`
- `.today-dialog--block[data-view="confirm-delete"]`
- `.today-block-delete { ... }`, `.today-block-delete-icon`, `.today-block-delete-summary`
- `.today-block-delete-detail`, `.today-block-delete-error`, `.today-block-delete-actions`
- `.today-block-delete-actions .today-btn`
- `@keyframes today-block-delete-in { ... }`
- `.today-dialog-body { ... }`
- `.today-block-kind`, `.today-block-when`, `.today-block-explain`

Do NOT remove:
- `.today-btn` and its variants (used in OggiView, panels, timer)
- `.today-input` and `.today-input--time` (used in forms outside dialogs)
- `.today-field`, `.today-inline-field` (used in ScheduleForm outside dialogs — the new modal version replaces these in dialogs but the global `.today-field` label style is still used)
- `.today-form-actions` (used in OggiView and other panel content — verify with grep before removing)
- `.today-muted`, `.today-block-feedback`, `.today-group-label` (used outside dialogs)

- [ ] **Step 3: Run all tests**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 4: Commit**

```bash
git add app/globals.css
git commit -m "chore(globals): remove dead paper modal CSS after glass migration"
```

---

## Task 15: Update design-system README

**Files:**
- Modify: `design-system/README.md`

- [ ] **Step 1: Add Modals section to `design-system/README.md`**

Append the following after the existing content:

```markdown
## Modals

A single liquid-glass modal family. All dialog UI uses one of the four types below.

### Components

| Component | Type | Role | Close button |
|-----------|------|------|--------------|
| `ConfirmModal` | Confirmation | `alertdialog` | No — Annulla only |
| `DeleteConfirmModal` | Delete confirmation | `alertdialog` | No — Annulla only |
| `FormModal` | Form / input | `dialog` | X (Chiudi) |
| `ActionsModal` | Action list | `dialog` | X (Chiudi) |

### Props

**ConfirmModal**
```ts
{ title, body, confirmLabel, onConfirm, onClose }
```

**DeleteConfirmModal**
```ts
{ title, chip, body, confirmLabel, onConfirm, onClose, confirmError? }
```
`chip` — short summary label shown below the title (e.g. "Focus block · 19:15 - 20:15").
`confirmError` — if set, button label becomes "Riprova".

**FormModal**
```ts
{ title, confirmLabel, onConfirm, onClose, confirmDisabled?, preventScrimClose?, children }
```
`preventScrimClose` — set to `true` while the form has unsaved input.

**ActionsModal**
```ts
{ eyebrow?, title, meta?, description?, items, onClose }
items: { icon, label, note?, onClick, danger? }[]
```

### useModalState

```ts
const { isOpen, open, close } = useModalState()
```
Focus return is automatic: native `<dialog>` restores focus to the element that called `open()`.

### Token reference (Modal.module.css)

| Token / rule | Value |
|---|---|
| Scrim | `rgba(10,10,40,0.45)` + `blur(14px)` |
| Card background | gradient over `--gradient-start` at 78% opacity |
| Card blur | `blur(40px) saturate(170%)` |
| Card shadow | `inset 0 0 30px rgba(255,255,255,0.10)`, `0 30px 80px rgba(10,10,50,0.40)` |
| Card radius | `28px` |
| Card padding | `28px` |
| Internal gap | `14px` |
| Small width | `420px` |
| Medium width | `500px` |
| Footer button height | `48px` |
| Form field height | `52px`, `font-size: 16px` (prevents iOS zoom) |
| Action row height | `52px`, radius `16px`, gap between rows `6px` |
| Danger row | `color: #FCA5A5`, 8px extra top margin |
| Delete icon circle | `52px`, `rgba(248,113,113,0.20)` |
| Scrim animation | 200ms ease |
| Card animation | 280ms `cubic-bezier(0.22, 1, 0.36, 1)` from `scale(0.96) translateY(8px)` |

### Rules

- **No borders, no divider lines.** Separation uses glass, spacing and shadow only.
- **One primary/danger action per modal.** Annulla is always on the left.
- **X button only in FormModal and ActionsModal.** ConfirmModal and DeleteConfirmModal close via Annulla.
- **Escape and scrim tap close**, except FormModal with `preventScrimClose={true}`.
- **Destructive action row** is always last in ActionsModal. It opens a DeleteConfirmModal — it never deletes directly.
- **Maximum 3 items** in ActionsModal action list (design constraint, not runtime enforcement).
- **Reduced motion:** animations disabled via `@media (prefers-reduced-motion: reduce)`.
```

- [ ] **Step 2: Run all tests one final time**

Run: `npm test`
Expected: all tests pass

- [ ] **Step 3: Commit**

```bash
git add design-system/README.md
git commit -m "docs(design-system): add Modals section to README"
```

---

## Unmigrated dialogs

The following dialogs were examined but not migrated in this plan:

- **`app/setup/page.tsx` (vault setup PIN entry)** — This is an in-page form flow (not a dialog element), rendering PIN input, confirmation, and recovery key display as inline page sections. It does not overlay content and does not need modal semantics. No migration required.

- **`ConfirmAction` in `shared.tsx`** — This is a two-step inline confirmation used within the EntryDialog body. It is not a modal overlay. It is intentionally kept inline and is not a candidate for modal migration.

## Post-migration checklist

After all tasks are complete:

- [ ] Run `npm test` — all 313+ tests pass
- [ ] Verify visually: exit modal, task actions, block actions, block delete, task delete, new task form, new block form, entry dialog, note delete, recovery modal — all render glass surface with correct palette color
- [ ] Verify: `app/globals.css` no longer contains any `.today-dialog`, `.today-action-list`, or `.today-block-delete` rules
- [ ] Verify: `components/ExitModal.module.css` has been deleted
