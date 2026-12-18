import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AltarScreen } from '@/components/quest/journey/altar-screen'
import { loadSelfFortune } from '@/lib/fortune/self-history'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: '운명의 제단' }

/** The reveal is built from the saved reading (recomputed, never stored). The general reading stays one tap away. */
export default async function AltarPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) redirect('/auth/login?next=/journey/altar')

  const snapshot = await loadSelfFortune(supabase, userId)
  if (!snapshot || !snapshot.calculation.ok) redirect('/fortune')

  return <AltarScreen result={snapshot.calculation.result} />
}
