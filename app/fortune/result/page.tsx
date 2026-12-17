import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { FortuneResultView } from '@/components/fortune/fortune-result-view'
import { ReadingScreen } from '@/components/quest/journey/reading-screen'
import { loadSelfFortune } from '@/lib/fortune/self-history'
import { loadCredits } from '@/lib/premium/credits'
import { createClient } from '@/lib/supabase/server'

// The premium reading calls an LLM from a server action on this page.
export const maxDuration = 90

export const metadata: Metadata = {
  title: '2027 신년 운세 결과',
}

/**
 * The signed-in user's own result, recomputed from the saved input (the engine
 * is deterministic): the full general reading, then "운명 여정 시작". Acquaintance results are shown on
 * /fortune and never reach here.
 */
export default async function FortuneResultPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (error || !userId) {
    redirect('/auth/login?next=/fortune/result')
  }

  const snapshot = await loadSelfFortune(supabase, userId)
  if (!snapshot) {
    redirect('/fortune')
  }

  if (!snapshot.calculation.ok) {
    return <FortuneResultView state={{ status: 'calc-failed', reason: snapshot.calculation.error }} />
  }

  const credits = await loadCredits(supabase)

  return (
    <ReadingScreen
      result={snapshot.calculation.result}
      save="saved"
      journeyHref="/"
      premium={{ source: { kind: 'saved' }, credits }}
    />
  )
}
