import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { buildDummyResult } from '@/components/fortune/dummy-result'
import { FortuneResultView } from '@/components/fortune/fortune-result-view'
import type { FortuneResultState } from '@/components/fortune/types'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: '2027 신년 운세 결과',
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/**
 * Dummy wiring until the engine lands. Preview query params:
 * - state=calculating | calc-failed | save-failed
 * - subject=acquaintance
 * - sample=no-hour (세 기둥, 출생지 미입력)
 *
 * TODO(engine): load the stored self result (or the just-calculated
 * acquaintance result) and map engine failures to `calc-failed`.
 */
function dummyState(params: Record<string, string | string[] | undefined>): FortuneResultState {
  const state = first(params.state)
  if (state === 'calculating') return { status: 'calculating' }
  if (state === 'calc-failed') {
    return {
      status: 'calc-failed',
      reason: '역법 데이터를 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.',
    }
  }
  const subject = first(params.subject) === 'acquaintance' ? 'acquaintance' : 'self'
  const result = buildDummyResult({ subject, hourKnown: first(params.sample) !== 'no-hour' })
  const save = subject === 'acquaintance' ? 'not-stored' : state === 'save-failed' ? 'failed' : 'saved'
  return { status: 'ready', result, save }
}

export default async function FortuneResultPage({ searchParams }: PageProps<'/fortune/result'>) {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims?.sub) {
    redirect('/auth/login?next=/fortune/result')
  }

  const state = dummyState(await searchParams)
  return (
    <FortuneResultView
      state={state}
      saveRetryHref={state.status === 'ready' && state.save === 'failed' ? '/fortune/result' : undefined}
    />
  )
}
