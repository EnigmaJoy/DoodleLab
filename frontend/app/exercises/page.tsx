// app/exercises/page.tsx
import type { Metadata } from 'next'
import { SECTIONS } from '@/lib/sections'
import { WorkspaceOnly } from '@/components/WorkspaceOnly'
import { SectionPlaceholder } from '@/components/SectionPlaceholder'

const section = SECTIONS.find(s => s.id === 'exercises')!
export const metadata: Metadata = { title: section.title }
export default function ExercisesPage() {
  return (
    <WorkspaceOnly>
      <SectionPlaceholder label={section.label} />
    </WorkspaceOnly>
  )
}
