import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { FortuneInputForm } from '@/components/fortune/fortune-input-form'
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

  return (
    <main className="flex flex-1 justify-center px-4 py-8 md:py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-lg">2027년 정미년 신년 운세</CardTitle>
          <CardDescription>
            태어난 날과 시간으로 사주를 계산해 한 해의 흐름을 풀어 드려요. 재미로 보는 운세예요.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FortuneInputForm today={todayInKorea()} onSubmit={submitFortune} />
        </CardContent>
      </Card>
    </main>
  )
}
