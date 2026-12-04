// app/page.tsx
import { ExperienceResolver } from '@/components/ExperienceResolver'
import type { AppView }       from '@/components/AppShell'

interface Props {
  searchParams: Promise<{ view?: string }>
}

export default async function Home({ searchParams }: Props) {
  const params                   = await searchParams
  const workspaceInitialView: AppView =
    params.view === 'menu' ? 'MENU_OPEN' : 'MENU_CLOSED'
  return <ExperienceResolver workspaceInitialView={workspaceInitialView} />
}
