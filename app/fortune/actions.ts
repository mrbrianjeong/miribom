'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import type { FortuneSubmitResult } from '@/components/fortune/fortune-input-form'
import type { FortuneInput } from '@/components/fortune/types'
import { validateFortuneInput } from '@/components/fortune/validate-input'
import { calculateFortune } from '@/lib/fortune/calculate'
import { saveSelfInput } from '@/lib/fortune/self-input'
import { createClient } from '@/lib/supabase/server'

function todayInKorea(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

/**
 * Calculates the fortune on the server.
 * - self: saves the input, then opens /fortune/result (recomputed from the saved input).
 *   If saving fails, the result is returned and shown in place with a save-failed notice.
 * - acquaintance: nothing is stored or logged; the result is returned and shown in place.
 */
export async function submitFortune(raw: FortuneInput): Promise<FortuneSubmitResult> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) {
    return { error: '로그인이 만료됐어요. 다시 로그인해 주세요.' }
  }

  // Server actions accept any payload, so check it again with the screen's rules.
  const checked = validateFortuneInput(
    {
      subject: raw?.subject === 'acquaintance' ? 'acquaintance' : 'self',
      name: String(raw?.name ?? ''),
      calendar: raw?.calendar === 'lunar' ? 'lunar' : 'solar',
      birthDate: String(raw?.birthDate ?? ''),
      isLeapMonth: raw?.isLeapMonth === true,
      birthTime: raw?.birthTime == null ? '' : String(raw.birthTime),
      birthTimeUnknown: raw?.birthTime == null,
      gender: raw?.gender === '남' || raw?.gender === '여' ? raw.gender : '',
      birthRegion: (raw?.birthRegion ?? '') as FortuneInput['birthRegion'] & string,
    },
    todayInKorea(),
  )
  if (!checked.ok) {
    return { error: Object.values(checked.errors).find(Boolean) ?? '입력값을 다시 확인해 주세요.' }
  }
  const input = checked.input

  const calculation = calculateFortune(input)
  if (!calculation.ok) {
    return { error: calculation.error }
  }

  if (input.subject === 'acquaintance') {
    return { state: { status: 'ready', result: calculation.result, save: 'not-stored' } }
  }

  const saved = await saveSelfInput(supabase, userId, input)
  if (!saved) {
    return { state: { status: 'ready', result: calculation.result, save: 'failed' } }
  }
  redirect('/fortune/result')
}

/** Deletes the signed-in user's saved fortune input (and so the history entry). */
export async function deleteSelfFortune(): Promise<{ ok: boolean }> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) return { ok: false }

  const { error } = await supabase.from('self_fortune_inputs').delete().eq('user_id', userId)
  if (error) return { ok: false }

  revalidatePath('/fortune', 'layout')
  return { ok: true }
}
