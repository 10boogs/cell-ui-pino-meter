import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSupabaseClient } from '../lib/supabase'
import type { UserProfile } from '../types'

type SupabaseSetup = {
  client: ReturnType<typeof getSupabaseClient> | null
  error: string | null
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Unable to load account details.'
}

export function useAuth() {
  const [supabaseSetup] = useState<SupabaseSetup>(() => {
    try {
      return { client: getSupabaseClient(), error: null }
    } catch (error) {
      return { client: null, error: getErrorMessage(error) }
    }
  })
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [authLoading, setAuthLoading] = useState(supabaseSetup.client !== null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(supabaseSetup.error)

  useEffect(() => {
    let isActive = true
    let unsubscribe = () => {}
    const supabase = supabaseSetup.client

    if (supabase) {
      function syncSession(nextSession: Session | null) {
        setSession(nextSession)
        setProfile(null)
        setProfileLoading(nextSession !== null)
        setAuthError(null)
      }

      const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
        if (isActive) {
          syncSession(nextSession)
          setAuthLoading(false)
        }
      })
      unsubscribe = () => data.subscription.unsubscribe()

      void supabase.auth
        .getSession()
        .then(({ data: sessionData, error }) => {
          if (error) {
            throw error
          }
          if (isActive) {
            syncSession(sessionData.session)
          }
        })
        .catch((error: unknown) => {
          if (isActive) {
            setAuthError(getErrorMessage(error))
          }
        })
        .finally(() => {
          if (isActive) {
            setAuthLoading(false)
          }
        })
    }

    return () => {
      isActive = false
      unsubscribe()
    }
  }, [supabaseSetup.client])

  useEffect(() => {
    let isActive = true
    const userId = session?.user.id
    const profileClient = supabaseSetup.client

    if (!userId || !profileClient) {
      return
    }
    const profileUserId: string = userId
    const activeClient: NonNullable<typeof profileClient> = profileClient

    async function loadProfile() {
      try {
        const { data, error } = await activeClient
          .from('profiles')
          .select('display_name,is_admin')
          .eq('id', profileUserId)
          .single()
          .returns<UserProfile>()

        if (error) {
          throw error
        }

        if (isActive) {
          setProfile(data)
          setAuthError(null)
        }
      } catch (error) {
        if (isActive) {
          setAuthError(getErrorMessage(error))
        }
      } finally {
        if (isActive) {
          setProfileLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      isActive = false
    }
  }, [session?.user.id, supabaseSetup.client])

  return {
    session,
    profile,
    setProfile,
    authLoading,
    profileLoading,
    authError,
    clearAuthError: () => setAuthError(null),
  }
}
