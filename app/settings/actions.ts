'use server'

import { revalidatePath } from 'next/cache'

import { createClient } from '@/lib/supabase/server'

export type UpdateProfileState = {
  status: 'idle' | 'success' | 'error'
  message?: string
}

const MAX_DISPLAY_NAME_LENGTH = 50

export async function updateDisplayName(
  _prevState: UpdateProfileState,
  formData: FormData
): Promise<UpdateProfileState> {
  const supabase = await createClient()
  const { data: claimsData } = await supabase.auth.getClaims()
  const userId = claimsData?.claims?.sub
  if (!userId) {
    return { status: 'error', message: 'You must be signed in.' }
  }

  const raw = formData.get('display_name')
  const displayName = typeof raw === 'string' ? raw.trim() : ''
  if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    return {
      status: 'error',
      message: `Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer.`,
    }
  }

  // RLS limits this to the caller's own row; updated_at is set by the database.
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: displayName || null })
    .eq('id', userId)
    .select('id')

  if (error) {
    return { status: 'error', message: error.message }
  }
  if (!data || data.length === 0) {
    return { status: 'error', message: 'Profile not found.' }
  }

  revalidatePath('/settings')
  return { status: 'success', message: 'Saved.' }
}
