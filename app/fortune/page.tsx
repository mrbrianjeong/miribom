import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { FortuneFlow } from '@/components/fortune/fortune-flow'
import { HistoryList } from '@/components/fortune/history-list'
import type { FortuneInput } from '@/components/fortune/types'
import type { FortuneInputDraft } from '@/components/fortune/validate-input'
import { loadSelfHistory } from '@/lib/fortune/self-history'
import { loadSelfInput } from '@/lib/fortune/self-input'
import { loadCredits } from '@/lib/premium/credits'
import { createClient } from '@/lib/supabase/server'

import { submitFortune } from './actions'

// The premium reading calls an LLM from a server action on this page.
export const maxDuration = 90

export const metadata: Metadata = {
  title: '2027 신년 운세 보기',
}

function todayInKorea(): string {
  // sv-SE formats as YYYY-MM-DD.
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

function toDraft(input: FortuneInput): Partial<FortuneInputDraft> {
  return {
    subject: 'self',
    name: input.name,
    calendar: input.calendar,
    birthDate: input.birthDate,
    isLeapMonth: input.isLeapMonth,
    birthTime: input.birthTime ?? '',
    birthTimeUnknown: input.birthTime === null,
    gender: input.gender,
    birthRegion: input.birthRegion ?? '',
  }
}

export default async function FortuneInputPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (error || !userId) {
    redirect('/auth/login?next=/fortune')
  }

  const [saved, history, credits] = await Promise.all([
    loadSelfInput(supabase, userId),
    loadSelfHistory(supabase, userId),
    loadCredits(supabase),
  ])

  return (
    <FortuneFlow
      today={todayInKorea()}
      onSubmit={submitFortune}
      defaultValues={saved ? toDraft(saved) : undefined}
      premiumCredits={credits}
      history={<HistoryList items={history} hrefFor={() => '/fortune/result'} />}
    />
  )
}
