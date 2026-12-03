import { NoteProvider } from '@/lib/note-context'

export default function CalendarLayout({ children }: { children: React.ReactNode }) {
  return <NoteProvider>{children}</NoteProvider>
}
