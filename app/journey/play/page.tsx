import type { Metadata } from 'next'

import { requireJourney } from '@/components/quest/journey/access'
import { PlayScreen } from '@/components/quest/journey/play-screen'

export const metadata: Metadata = { title: '마을 놀이터' }

export default async function PlayPage() {
  await requireJourney('/journey/play')
  return <PlayScreen />
}
