import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { Language, ThemeMode, WorkspaceMode, PlanType, BusinessType } from '@/types'
import { PLAN_ENTITLEMENTS } from '@/types'
import i18n from '@/i18n'

interface AppContextType {
  language: Language
  setLanguage: (lang: Language) => void
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void
  resolvedTheme: 'light' | 'dark'
  workspaceMode: WorkspaceMode
  setWorkspaceMode: (mode: WorkspaceMode) => void
  plan: PlanType
  setPlan: (plan: PlanType) => void
  entitlements: (typeof PLAN_ENTITLEMENTS)[PlanType]
  businessType: BusinessType | null
  setBusinessType: (type: BusinessType | null) => void
  isOnline: boolean
  toggleOnline: () => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('language') as Language) || 'en'
    }
    return 'en'
  })

  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('theme') as ThemeMode) || 'system'
    }
    return 'system'
  })

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('workspaceMode') as WorkspaceMode) || 'simple'
    }
    return 'simple'
  })

  const [plan, setPlan] = useState<PlanType>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('plan') as PlanType) || 'free'
    }
    return 'free'
  })

  const [businessType, setBusinessType] = useState<BusinessType | null>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('businessType') as BusinessType) || null
    }
    return null
  })

  const [isOnline, setIsOnline] = useState(true)

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    localStorage.setItem('language', language)
    document.documentElement.lang = language
  }, [language])

  // Switches the active i18next language in addition to persisting the choice
  // (the effect above stores it and updates documentElement.lang).
  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang)
    void i18n.changeLanguage(lang)
  }, [])

  useEffect(() => {
    localStorage.setItem('theme', theme)
    const root = document.documentElement
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.classList.toggle('dark', prefersDark)
      setResolvedTheme(prefersDark ? 'dark' : 'light')
    } else {
      root.classList.toggle('dark', theme === 'dark')
      setResolvedTheme(theme === 'dark' ? 'dark' : 'light')
    }
  }, [theme])

  useEffect(() => {
    localStorage.setItem('workspaceMode', workspaceMode)
  }, [workspaceMode])

  useEffect(() => {
    localStorage.setItem('plan', plan)
  }, [plan])

  useEffect(() => {
    if (businessType) {
      localStorage.setItem('businessType', businessType)
    }
  }, [businessType])

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    setIsOnline(navigator.onLine)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const toggleOnline = useCallback(() => {
    setIsOnline((prev) => !prev)
  }, [])

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        theme,
        setTheme,
        resolvedTheme,
        workspaceMode,
        setWorkspaceMode,
        plan,
        setPlan,
        entitlements: PLAN_ENTITLEMENTS[plan],
        businessType,
        setBusinessType,
        isOnline,
        toggleOnline,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}