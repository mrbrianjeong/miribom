import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { QuestSettingsPanel } from '@/components/quest/journey/quest-settings-panel'
import { SettingsForm } from '@/components/settings-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Settings',
}

export default async function SettingsPage() {
  const supabase = await createClient()

  // Authorize from the server-verified identity, not from client state.
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
  const userId = claimsData?.claims?.sub
  if (claimsError || !userId) {
    redirect('/auth/login?next=/settings')
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('email, display_name')
    .eq('id', userId)
    .single()

  if (error || !profile) {
    throw new Error('Could not load your profile.')
  }

  return (
    <main className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto p-4 md:p-10">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-lg font-medium tracking-normal">Settings</CardTitle>
          <CardDescription>Manage your profile</CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm email={profile.email} displayName={profile.display_name ?? ''} />
        </CardContent>
      </Card>
      <Card className="mt-4 w-full max-w-sm">
        <CardContent>
          <QuestSettingsPanel />
        </CardContent>
      </Card>
    </main>
  )
}
