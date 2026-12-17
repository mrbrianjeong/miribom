'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HistoryIcon, HomeIcon, SettingsIcon, SparklesIcon, type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

const TABS: { href: string; label: string; icon: LucideIcon; match: (path: string) => boolean }[] = [
  { href: '/', label: '홈', icon: HomeIcon, match: (p) => p === '/' },
  {
    href: '/fortune',
    label: '운세 보기',
    icon: SparklesIcon,
    match: (p) => p === '/fortune' || p.startsWith('/fortune/result'),
  },
  { href: '/fortune/history', label: '기록', icon: HistoryIcon, match: (p) => p.startsWith('/fortune/history') },
  { href: '/settings', label: '설정', icon: SettingsIcon, match: (p) => p.startsWith('/settings') },
]

/** Phone-only bottom navigation. The header carries the same links on wider screens. */
export function MobileTabBar() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map((tab) => {
          const active = tab.match(pathname)
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-14 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <tab.icon aria-hidden className="size-5" />
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
