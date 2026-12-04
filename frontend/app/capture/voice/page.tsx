// app/capture/voice/page.tsx
import type { Metadata } from 'next'
import { VoiceCapture } from '@/components/pocket/VoiceCapture'

export const metadata: Metadata = { title: 'Cattura un pensiero · Æra' }

export default function VoiceCapturePage() {
  return <VoiceCapture />
}
