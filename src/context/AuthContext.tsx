import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

export interface KoraProfile {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  full_name: string | null
  avatar_url: string | null
  language: string | null
  theme: string | null
  workspace_mode: string | null
}

interface SignUpInput {
  firstName: string
  lastName: string
  email: string
  password: string
  phone?: string
  country?: string
}

interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: KoraProfile | null
  loading: boolean
  pendingWelcome: string | null
  displayName: string
  surname: string
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (input: SignUpInput) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>
  signOut: () => Promise<void>
  updateProfile: (values: Partial<KoraProfile>) => Promise<{ error: string | null }>
  consumeWelcome: () => void
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const PROFILE_CACHE_KEY = 'kora.profile.cache'

interface CachedProfile {
  firstName: string
  lastName: string
  email: string
}

function readCache(): CachedProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_KEY)
    return raw ? (JSON.parse(raw) as CachedProfile) : null
  } catch {
    return null
  }
}

function writeCache(profile: CachedProfile) {
  try {
    localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile))
  } catch {
    // Storage can be unavailable in private mode; the DB remains the source of truth.
  }
}

function metadataName(user: User | null) {
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>
  const firstName = typeof meta.first_name === 'string' ? meta.first_name : ''
  const lastName = typeof meta.last_name === 'string' ? meta.last_name : ''
  const fullName = typeof meta.full_name === 'string' ? meta.full_name : ''
  if (!firstName && !lastName && fullName) {
    const parts = fullName.trim().split(/\s+/)
    return { firstName: parts[0] ?? '', lastName: parts.slice(1).join(' ') }
  }
  return { firstName, lastName }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<KoraProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [pendingWelcome, setPendingWelcome] = useState<string | null>(null)

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null)
      return
    }

    const { firstName, lastName } = metadataName(user)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()

      if (!error && data) {
        const next: KoraProfile = {
          id: data.id,
          email: data.email ?? user.email ?? '',
          first_name: data.first_name ?? firstName ?? null,
          last_name: data.last_name ?? lastName ?? null,
          full_name: data.full_name ?? null,
          avatar_url: data.avatar_url ?? null,
          language: data.language ?? null,
          theme: data.theme ?? null,
          workspace_mode: data.workspace_mode ?? null,
        }
        setProfile(next)
        writeCache({
          firstName: next.first_name ?? '',
          lastName: next.last_name ?? '',
          email: next.email,
        })
        return
      }

      if (error && error.code !== 'PGRST116' && error.code !== 'PGRST205') {
        console.warn('Could not load Kora profile:', error.message)
      }
    } catch (err) {
      console.warn('Could not reach the profiles table:', err)
    }

    // Auth still works even before the SQL schema has been applied.
    const fallback: KoraProfile = {
      id: user.id,
      email: user.email ?? '',
      first_name: firstName || null,
      last_name: lastName || null,
      full_name: [firstName, lastName].filter(Boolean).join(' ') || null,
      avatar_url: null,
      language: null,
      theme: null,
      workspace_mode: null,
    }
    setProfile(fallback)
    writeCache({ firstName, lastName, email: fallback.email })
  }, [])

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        setSession(data.session)
        if (data.session) {
          // The confirmation link can restore the session on page load. Keep
          // the one-time surname marker so the welcome still plays.
          const storedSurname = localStorage.getItem('kora.welcome.surname')
          if (storedSurname) setPendingWelcome(storedSurname)
        }
        return loadProfile(data.session?.user ?? null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      void loadProfile(nextSession?.user ?? null)
      if (nextSession) {
        const storedSurname = localStorage.getItem('kora.welcome.surname')
        if (storedSurname) setPendingWelcome(storedSurname)
      }
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [loadProfile])

  const resolvedName = useMemo(() => {
    const cached = readCache()
    const firstName =
      profile?.first_name || metadataName(session?.user ?? null).firstName || cached?.firstName || ''
    const lastName =
      profile?.last_name || metadataName(session?.user ?? null).lastName || cached?.lastName || ''
    return {
      firstName,
      lastName,
      displayName:
        profile?.full_name ||
        [firstName, lastName].filter(Boolean).join(' ') ||
        session?.user?.email?.split('@')[0] ||
        'there',
    }
  }, [profile, session])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) return { error: error.message }
      setSession(data.session)
      await loadProfile(data.user)
      const user = data.user
      const meta = metadataName(user)
      const cached = readCache()
      let surname = meta.lastName || cached?.lastName || ''
      if (!surname) {
        const { data: stored } = await supabase
          .from('profiles')
          .select('last_name, full_name')
          .eq('id', user.id)
          .maybeSingle()
        const storedLast = typeof stored?.last_name === 'string' ? stored.last_name.trim() : ''
        const nameParts =
          typeof stored?.full_name === 'string' ? stored.full_name.trim().split(/\s+/).filter(Boolean) : []
        surname = storedLast || (nameParts.length > 1 ? nameParts[nameParts.length - 1] : '')
      }
      if (surname) {
        localStorage.setItem('kora.welcome.surname', surname)
        setPendingWelcome(surname)
      }
      return { error: null }
    },
    [loadProfile]
  )

  const signUp = useCallback(
    async ({ firstName, lastName, email, password, phone = '', country = '' }: SignUpInput) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            full_name: `${firstName.trim()} ${lastName.trim()}`.trim(),
            phone: phone.trim(),
            country: country.trim(),
          },
        },
      })

      if (error) return { error: error.message, needsEmailConfirmation: false }

      writeCache({ firstName, lastName, email })

      // Keep phone/country on the profile too. Best effort: the SQL trigger
      // normally does this, and the profile may not exist before the schema
      // has been applied, so a failure here must never block sign-up.
      if (data.user) {
        void supabase
          .from('profiles')
          .upsert(
            {
              id: data.user.id,
              email,
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              full_name: `${firstName.trim()} ${lastName.trim()}`.trim(),
              phone: phone.trim() || null,
              country: country.trim() || null,
            },
            { onConflict: 'id' }
          )
          .then(({ error: profileError }) => {
            if (profileError) console.warn('Could not save phone/country:', profileError.message)
          })
      }

      if (!data.session) {
        // Email confirmation is still enabled for this Supabase project, so
        // there is no session yet. The surname marker is kept for the moment
        // the account is confirmed and the welcome greeting plays.
        localStorage.setItem('kora.welcome.surname', lastName.trim())
        return { error: null, needsEmailConfirmation: true }
      }

      await loadProfile(data.user)
      setSession(data.session)
      localStorage.setItem('kora.welcome.surname', lastName.trim())
      setPendingWelcome(lastName.trim())
      return { error: null, needsEmailConfirmation: false }
    },
    [loadProfile]
  )

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
    setPendingWelcome(null)
    localStorage.removeItem('kora.welcome.surname')
    localStorage.removeItem(PROFILE_CACHE_KEY)
    localStorage.removeItem('kora.activeBusinessId')
  }, [])

  const updateProfile = useCallback(
    async (values: Partial<KoraProfile>) => {
      if (!session?.user) return { error: 'You need to sign in first.' }
      try {
        const { error } = await supabase.from('profiles').upsert({
          id: session.user.id,
          email: session.user.email,
          ...values,
          updated_at: new Date().toISOString(),
        })
        if (error) return { error: error.message }
        await loadProfile(session.user)
        return { error: null }
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Could not save your profile.' }
      }
    },
    [loadProfile, session]
  )

  const consumeWelcome = useCallback(() => {
    setPendingWelcome(null)
    localStorage.removeItem('kora.welcome.surname')
  }, [])

  const refreshProfile = useCallback(async () => {
    await loadProfile(session?.user ?? null)
  }, [loadProfile, session])

  const value: AuthContextValue = {
    session,
    user: session?.user ?? null,
    profile,
    loading,
    pendingWelcome,
    displayName: resolvedName.displayName,
    surname: resolvedName.lastName,
    signIn,
    signUp,
    signOut,
    updateProfile,
    consumeWelcome,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside an AuthProvider')
  return context
}
