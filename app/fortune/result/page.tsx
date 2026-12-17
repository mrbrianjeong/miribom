import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { FortuneResultView } from '@/components/fortune/fortune-result-view'
import type { FortuneResultState } from '@/components/fortune/types'
import { calculateFortune } from '@/lib/fortune/calculate'
import { loadSelfInput } from '@/lib/fortune/self-input'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: '2027 신년 운세 결과',
}

/**
 * The signed-in user's own result, recomputed from the saved input (the engine
 * is deterministic). Acquaintance results are shown on /fortune and never reach here.
 */
export default async function FortuneResultPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (error || !userId) {
    redirect('/auth/login?next=/fortune/result')
  }

  const input = await loadSelfInput(supabase, userId)
  if (!input) {
    redirect('/fortune')
  }

  const calculation = calculateFortune(input)
  const state: FortuneResultState = calculation.ok
    ? { status: 'ready', result: calculation.result, save: 'saved' }
    : { status: 'calc-failed', reason: calculation.error }

  return <FortuneResultView state={state} />
}
