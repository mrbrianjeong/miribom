'use server'

import { redirect } from 'next/navigation'

import type { FortuneSubmitResult } from '@/components/fortune/fortune-input-form'
import type { FortuneInput } from '@/components/fortune/types'
import { createClient } from '@/lib/supabase/server'

/**
 * Placeholder until the calculation engine lands: it only checks the session
 * and opens the dummy result. Only non-identifying flags go into the URL so no
 * acquaintance name or birth data reaches logs.
 *
 * TODO(engine): validate again on the server, run the engine, store the self
 * result, then redirect to the stored result (self) or render it directly
 * (acquaintance, not stored).
 */
export async function submitFortune(input: FortuneInput): Promise<FortuneSubmitResult> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims?.sub) {
    return { error: '로그인이 만료됐어요. 다시 로그인해 주세요.' }
  }

  const params = new URLSearchParams()
  if (input.subject === 'acquaintance') params.set('subject', 'acquaintance')
  if (input.birthTime === null) params.set('sample', 'no-hour')
  const query = params.toString()
  redirect(query ? `/fortune/result?${query}` : '/fortune/result')
}
