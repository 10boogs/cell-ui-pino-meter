import { useState, type FormEvent } from 'react'
import { getSupabaseClient } from '../lib/supabase'
import type { UserProfile } from '../types'

type ProfileDialogProps = {
  userId: string
  profile: UserProfile
  onClose: () => void
  onSaved: (profile: UserProfile) => void
}

function ProfileDialog({
  userId,
  profile,
  onClose,
  onSaved,
}: ProfileDialogProps) {
  const [displayName, setDisplayName] = useState(profile.display_name)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSaving(true)

    try {
      const { data, error: updateError } = await getSupabaseClient()
        .from('profiles')
        .update({ display_name: displayName.trim() })
        .eq('id', userId)
        .select('display_name,is_admin')
        .single()

      if (updateError) {
        throw updateError
      }

      onSaved(data)
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Unable to update your name.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section
        className="auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
      >
        <button
          className="dialog-close"
          type="button"
          aria-label="Close profile dialog"
          onClick={onClose}
        >
          x
        </button>
        <p className="eyebrow">Your account</p>
        <h2 id="profile-title">Change display name</h2>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Display name
            <input
              autoComplete="nickname"
              maxLength={50}
              minLength={1}
              required
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </label>
          {error && (
            <p className="form-message form-error" role="alert">
              {error}
            </p>
          )}
          <button className="form-submit" type="submit" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save name'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default ProfileDialog
