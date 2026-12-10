import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import en from './locales/en.json'
import fr from './locales/fr.json'
import rw from './locales/rw.json'

// Read the persisted language directly from localStorage (no AppContext import
// here — importing it would create a circular dependency between this module
// and AppContext).
const supportedLanguages = ['en', 'fr', 'rw']
const storedLanguage =
  typeof window !== 'undefined' ? localStorage.getItem('language') : null
const initialLanguage =
  storedLanguage && supportedLanguages.includes(storedLanguage)
    ? storedLanguage
    : 'en'

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      fr: { translation: fr },
      rw: { translation: rw },
    },
    lng: initialLanguage,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  })

export default i18n