import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { requireJourney } from '@/components/quest/journey/access'
import { PlaceScreen } from '@/components/quest/journey/place-screen'
import type { PlaceId } from '@/lib/quest/types'

export const metadata: Metadata = { title: '운명 여정' }

const PLACES: readonly PlaceId[] = ['castle', 'rooftop', 'harbor', 'mine']

export default async function PlacePage({ params }: PageProps<'/journey/place/[place]'>) {
  const { place } = await params
  if (!PLACES.includes(place as PlaceId)) notFound()
  await requireJourney(`/journey/place/${place}`)
  return <PlaceScreen place={place as PlaceId} />
}
