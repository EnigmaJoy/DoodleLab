// app/board/[id]/page.tsx
import type { Metadata } from 'next'
import { WorkspaceOnly } from '@/components/WorkspaceOnly'
import { NoteDetail } from '@/components/board/NoteDetail'

export const metadata: Metadata = { title: 'Nota' }

export default async function NotePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <WorkspaceOnly>
      <NoteDetail id={id} />
    </WorkspaceOnly>
  )
}
