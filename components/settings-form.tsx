'use client'

import { useActionState } from 'react'

import { updateDisplayName, type UpdateProfileState } from '@/app/settings/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const initialState: UpdateProfileState = { status: 'idle' }

export function SettingsForm({ email, displayName }: { email: string; displayName: string }) {
  const [state, formAction, isPending] = useActionState(updateDisplayName, initialState)

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" value={email} readOnly disabled />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="display_name">Display name</Label>
        <Input
          id="display_name"
          name="display_name"
          defaultValue={displayName}
          maxLength={50}
          autoComplete="nickname"
        />
      </div>
      {state.message && (
        <p
          role="status"
          className={state.status === 'error' ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
        >
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Saving...' : 'Save'}
      </Button>
    </form>
  )
}
