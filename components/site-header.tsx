import Link from 'next/link'

import { LogoutButton } from '@/components/logout-button'
import { buttonVariants } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'

export async function SiteHeader() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const isSignedIn = Boolean(data?.claims)

  return (
    <header className="border-b">
      <div className="mx-auto flex h-12 w-full max-w-5xl items-center justify-between px-6">
        <Link href="/" className="text-sm font-semibold">
          Miribom
        </Link>
        <nav className="flex items-center gap-1">
          {isSignedIn ? (
            <>
              <Link href="/fortune" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                신년 운세
              </Link>
              <Link href="/settings" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Settings
              </Link>
              <LogoutButton />
            </>
          ) : (
            <Link href="/auth/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
