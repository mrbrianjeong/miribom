import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { DUMMY_HISTORY } from '@/components/fortune/dummy-history'
import { HistoryList } from '@/components/fortune/history-list'
import { buttonVariants } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export const metadata: Metadata = {
  title: '운세 기록',
}

export default async function FortuneHistoryPage() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims?.sub) {
    redirect('/auth/login?next=/fortune/history')
  }

  // TODO(engine): load the signed-in user's saved self results.
  const items = DUMMY_HISTORY

  return (
    <main className="flex flex-1 justify-center px-4 py-8 md:py-12">
      <div className="flex w-full max-w-xl flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">운세 기록</h1>
          <Link href="/fortune" className={buttonVariants({ size: 'sm' })}>
            새 운세 보기
          </Link>
        </div>
        <HistoryList items={items} hrefFor={(item) => `/fortune/result?id=${item.id}`} />
      </div>
    </main>
  )
}
