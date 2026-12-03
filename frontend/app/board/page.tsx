// app/board/page.tsx
import type { Metadata } from 'next'
import { NoteBoard } from '@/components/board/NoteBoard'

export const metadata: Metadata = { title: 'Lavagna' }

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ dueDate?: string }>
}) {
  const params = await searchParams
  return <NoteBoard initialDueDate={params.dueDate} />
}
