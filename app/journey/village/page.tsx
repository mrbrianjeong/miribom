import type { Metadata } from 'next'

import { requireJourney } from '@/components/quest/journey/access'
import { VillageScreen } from '@/components/quest/journey/village-screen'

export const metadata: Metadata = { title: '미리봄 마을' }

export default async function VillagePage() {
  await requireJourney('/journey/village')
  return <VillageScreen />
}
