'use client'

import { useRouter } from 'next/navigation'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'

export function LogoutButton() {
  const router = useRouter()

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace('/')
    // Re-render server components (the shared header) without the session.
    router.refresh()
  }

  return (
    <Button variant="ghost" size="sm" onClick={logout} className="max-md:h-11 max-md:px-3 max-md:text-sm">
      로그아웃
    </Button>
  )
}
