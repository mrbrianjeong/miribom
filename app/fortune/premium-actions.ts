'use server'

import type { FortuneInput } from '@/components/fortune/types'
import { validateFortuneInput } from '@/components/fortune/validate-input'
import { calculateFortune } from '@/lib/fortune/calculate'
import { loadSelfInput } from '@/lib/fortune/self-input'
import { type PremiumCredits, loadCredits } from '@/lib/premium/credits'
import { getCharacter, isCharacterId } from '@/lib/premium/characters'
import { buildReadingFacts } from '@/lib/premium/facts'
import { generateReading } from '@/lib/premium/openrouter'
import { type PremiumReadingResponse, runPremiumReading } from '@/lib/premium/service'
import { createClient } from '@/lib/supabase/server'

export type PremiumSource =
  /** The signed-in user's saved self input, read from the database. */
  | { kind: 'saved' }
  /** An input the screen still holds (acquaintance, or a self input that failed to save). Never stored. */
  | { kind: 'input'; input: FortuneInput }

function todayInKorea(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

/** Remaining premium credits for the signed-in user, or null when signed out or on a lookup failure. */
export async function getPremiumCredits(): Promise<PremiumCredits | null> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims?.sub) return null
  return loadCredits(supabase)
}

/**
 * Reads the engine result aloud in a character's voice. The result is recomputed on the server from
 * the input (never taken from the client), so the model only ever sees what the engine produced.
 * Nothing about the input or the generated text is stored or logged; only the usage count changes.
 */
export async function requestPremiumReading(
  source: PremiumSource,
  characterId: string,
): Promise<PremiumReadingResponse> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) return { status: 'unauthorized' }

  let input: FortuneInput | null
  if (source?.kind === 'saved') {
    input = await loadSelfInput(supabase, userId)
  } else if (source?.kind === 'input') {
    const raw = source.input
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
    input = checked.ok ? checked.input : null
  } else {
    input = null
  }
  if (!input) return { status: 'invalid-input', message: '입력값을 다시 확인해 주세요.' }

  const calculation = calculateFortune(input)
  if (!calculation.ok) return { status: 'invalid-input', message: calculation.error }

  const character = getCharacter(isCharacterId(characterId) ? characterId : null)

  return runPremiumReading({
    supabase,
    facts: buildReadingFacts(calculation.result),
    character,
    generate: (facts, card) =>
      generateReading(facts, card, {
        apiKey: process.env.OPENROUTER_API_KEY,
        modelOverride: process.env.OPENROUTER_MODEL,
      }),
  })
}
