import { FortuneVillage } from '@/components/village/fortune-village'
import { HowItWorks } from '@/components/village/how-it-works'
import { historyOf, loadSelfFortune } from '@/lib/fortune/self-history'
import { createClient } from '@/lib/supabase/server'

export default async function Home() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub

  if (!userId) {
    return (
      <FortuneVillage access="guest">
        <HowItWorks />
      </FortuneVillage>
    )
  }

  const snapshot = await loadSelfFortune(supabase, userId)
  if (!snapshot || !snapshot.calculation.ok) {
    return (
      <FortuneVillage access="needs-input">
        <HowItWorks />
      </FortuneVillage>
    )
  }

  return (
    <FortuneVillage
      access="ready"
      result={snapshot.calculation.result}
      save="saved"
      storageKey="self"
      history={historyOf(snapshot)}
    />
  )
}
