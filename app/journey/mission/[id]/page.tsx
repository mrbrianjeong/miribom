import type { Metadata } from 'next'

import { requireJourney } from '@/components/quest/journey/access'
import { MissionRunner } from '@/components/quest/journey/mission-runner'

export const metadata: Metadata = { title: '미션' }

export default async function MissionPage({ params }: PageProps<'/journey/mission/[id]'>) {
  const { id } = await params
  await requireJourney(`/journey/mission/${id}`)
  return <MissionRunner missionId={id} />
}
