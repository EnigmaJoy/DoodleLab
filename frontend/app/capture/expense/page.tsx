// app/capture/expense/page.tsx
import type { Metadata } from 'next'
import { ExpenseCapture } from '@/components/pocket/ExpenseCapture'

export const metadata: Metadata = { title: 'Nuova spesa · Æra' }

export default function ExpenseCapturePage() {
  return <ExpenseCapture />
}
