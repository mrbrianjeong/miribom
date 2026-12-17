import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { DUMMY_HISTORY } from '@/components/fortune/dummy-history'
import { FortuneInputForm } from '@/components/fortune/fortune-input-form'
import { HistoryList } from '@/components/fortune/history-list'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/server'

import { submitFortune } from './actions'

export const metadata: Metadata = {
  title: '2027 신년 운세 보기',
}

function todayInKorea(): string {
  // sv-SE formats as YYYY-MM-DD.
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

export default async function FortuneInputPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims?.sub) {
    redirect('/auth/login?next=/fortune')
  }

  // TODO(engine): load the signed-in user's saved self results.
  const history = DUMMY_HISTORY

  return (
    <main className="flex flex-1 justify-center px-4 py-6 md:py-12">
      {/* Mobile: 기록(최근 3개) → 입력 폼 한 열. PC: 입력 폼 | 기록 두 열. */}
      <div className="grid w-full max-w-5xl items-start gap-4 md:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] md:gap-8">
        <div className="order-2 md:order-1">
          <Card>
            <CardHeader>
              <CardTitle>
                <h1 className="font-heading text-lg font-medium">2027년 정미년 신년 운세</h1>
              </CardTitle>
              <CardDescription>
                태어난 날과 시간으로 사주를 계산해 한 해의 흐름을 풀어 드려요. 재미로 보는 운세예요.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FortuneInputForm today={todayInKorea()} onSubmit={submitFortune} />
            </CardContent>
          </Card>
        </div>
        <aside className="order-1 md:order-2 md:sticky md:top-6">
          <div className="md:hidden">
            <HistoryList
              items={history}
              limit={history.length > 0 ? 1 : 0}
              allHref="/fortune/history"
              hrefFor={(item) => `/fortune/result?id=${item.id}`}
            />
          </div>
          <div className="hidden md:block">
            <HistoryList
              items={history}
              limit={5}
              allHref="/fortune/history"
              hrefFor={(item) => `/fortune/result?id=${item.id}`}
            />
          </div>
        </aside>
      </div>
    </main>
  )
}
