import { useState, type FormEvent } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faRightToBracket } from '@fortawesome/free-solid-svg-icons'
import { getSupabaseClient } from '../lib/supabase'

type AuthMode = 'sign-in' | 'sign-up'

type AuthDialogProps = {
  onClose: () => void
}

function AuthDialog({ onClose }: AuthDialogProps) {
  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setIsSubmitting(true)

    try {
      const supabase = getSupabaseClient()

      if (mode === 'sign-up') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: displayName.trim(),
            },
          },
        })

        if (signUpError) {
          throw signUpError
        }

        if (data.session) {
          onClose()
        } else {
          setNotice('Account created. Check your email to finish signing in.')
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (signInError) {
          throw signInError
        }

        onClose()
      }
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Unable to authenticate.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError(null)
    setNotice(null)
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
        aria-labelledby="auth-title"
      >
        <button
          className="dialog-close"
          type="button"
          aria-label="Close sign-in dialog"
          onClick={onClose}
        >
          x
        </button>
        <p className="eyebrow">Pino Meter membership</p>
        <h2 id="auth-title">
          {mode === 'sign-in' ? 'Welcome back' : 'Join the conversation'}
        </h2>
        <p className="auth-intro">
          Sign in to give your take on Pino's watched titles. Don't want to sign in? Leave a comment as a guest!
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'sign-up' && (
            <label>
              Display name
              <input
                autoComplete="nickname"
                maxLength={50}
                required
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </label>
          )}
          <label>
            Email
            <input
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              autoComplete={
                mode === 'sign-up' ? 'new-password' : 'current-password'
              }
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          {error && (
            <p className="form-message form-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="form-message" role="status">
              {notice}
            </p>
          )}

          <button
            className="form-submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              'Please wait...'
            ) : mode === 'sign-in' ? (
              <>
                <FontAwesomeIcon
                  icon={faRightToBracket}
                  aria-hidden="true"
                />
                Sign in
              </>
            ) : (
              'Create account'
            )}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'sign-in' ? 'New around here?' : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() =>
              changeMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')
            }
          >
            {mode === 'sign-in' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </section>
    </div>
  )
}

export default AuthDialog
