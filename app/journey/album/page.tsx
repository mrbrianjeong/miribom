import type { Metadata } from 'next'

import { AlbumScreen } from '@/components/quest/journey/album-screen'

export const metadata: Metadata = { title: '타로 도감' }

// Progress lives in this browser only, so the album needs no sign-in.
export default function AlbumPage() {
  return <AlbumScreen />
}
