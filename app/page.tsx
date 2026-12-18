import { JourneyMap } from '@/components/quest/journey/journey-map'
import { loadJourneyAccess } from '@/components/quest/journey/access'

export default async function Home() {
  const { access, name } = await loadJourneyAccess()
  return <JourneyMap access={access} name={name} />
}
