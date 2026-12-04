// app/calendar/page.tsx
import type { Metadata } from 'next'
import { WorkspaceOnly } from '@/components/WorkspaceOnly'
import { CalendarView } from '@/components/CalendarView'

export const metadata: Metadata = { title: 'Calendario' }

export default function CalendarPage() {
  return (
    <WorkspaceOnly>
      <CalendarView />
    </WorkspaceOnly>
  )
}
