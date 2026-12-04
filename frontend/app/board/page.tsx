// app/board/page.tsx
import type { Metadata } from 'next'
import { WorkspaceOnly } from '@/components/WorkspaceOnly'
import { NoteBoard } from '@/components/board/NoteBoard'

export const metadata: Metadata = { title: 'Lavagna' }

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ dueDate?: string }>
}) {
  const params = await searchParams
  return (
    <WorkspaceOnly>
      <NoteBoard initialDueDate={params.dueDate} />
    </WorkspaceOnly>
  )
}
