// app/notebook/page.tsx
import type { Metadata } from 'next'
import { SECTIONS } from '@/lib/sections'
import { WorkspaceOnly } from '@/components/WorkspaceOnly'
import { SectionPlaceholder } from '@/components/SectionPlaceholder'

const section = SECTIONS.find(s => s.id === 'notebook')!
export const metadata: Metadata = { title: section.title }
export default function NotebookPage() {
  return (
    <WorkspaceOnly>
      <SectionPlaceholder label={section.label} />
    </WorkspaceOnly>
  )
}
