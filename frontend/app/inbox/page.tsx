// app/inbox/page.tsx
import type { Metadata } from 'next'
import { SECTIONS } from '@/lib/sections'
import { WorkspaceOnly } from '@/components/WorkspaceOnly'
import { SectionPlaceholder } from '@/components/SectionPlaceholder'

const section = SECTIONS.find(s => s.id === 'inbox')!
export const metadata: Metadata = { title: section.title }
export default function InboxPage() {
  return (
    <WorkspaceOnly>
      <SectionPlaceholder label={section.label} />
    </WorkspaceOnly>
  )
}
