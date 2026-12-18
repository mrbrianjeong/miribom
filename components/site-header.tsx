import Link from 'next/link'

import { Wordmark } from '@/components/brand/wordmark'
import { LogoutButton } from '@/components/logout-button'
import { MobileTabBar } from '@/components/mobile-tab-bar'
import { buttonVariants } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'

export async function SiteHeader() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const isSignedIn = Boolean(data?.claims)

  return (
    <>
      <header className="shrink-0 border-b">
        <div className="mx-auto flex h-12 w-full max-w-5xl items-center justify-between px-4 md:px-6">
          <Link href="/" className="py-1" aria-label="미리봄 홈">
            <Wordmark className="text-2xl md:text-[1.75rem]" />
          </Link>
          <nav className="flex items-center gap-1" aria-label="사이트 메뉴">
            {isSignedIn ? (
              <>
                {/* PC: 상단 메뉴. 모바일은 하단 탭바가 같은 역할을 한다. */}
                <Link href="/" className={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' max-md:hidden'}>
                  운명 여정
                </Link>
                <Link href="/fortune/result" className={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' max-md:hidden'}>
                  내 풀이
                </Link>
                <Link href="/journey/album" className={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' max-md:hidden'}>
                  도감
                </Link>
                <Link
                  href="/fortune/history"
                  className={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' max-md:hidden'}
                >
                  운세 기록
                </Link>
                <Link href="/settings" className={buttonVariants({ variant: 'ghost', size: 'sm' }) + ' max-md:hidden'}>
                  설정
                </Link>
                <LogoutButton />
              </>
            ) : (
              <Link href="/auth/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                로그인
              </Link>
            )}
          </nav>
        </div>
      </header>
      {isSignedIn && <MobileTabBar />}
    </>
  )
}
