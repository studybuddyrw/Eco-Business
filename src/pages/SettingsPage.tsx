import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  LayoutDashboard, Menu, X, Moon, Sun, Monitor, Smartphone, Layers,
  ChevronDown,
  Shield, Lock, Key, User, Bell as BellIcon, Palette, Languages,
  CreditCard as CreditCardIcon, Building2, SlidersHorizontal,
  Users, Settings, Globe, CheckCircle, AlertTriangle
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { BUSINESS_TYPE_LABELS, type BusinessType } from '@/types';
import { BusinessProfileSettings } from '@/pages/settings/BusinessProfileSettings';

const settingsSections = [
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'language', label: 'Language', icon: Languages },
  { id: 'notifications', label: 'Notifications', icon: BellIcon },
  { id: 'privacy', label: 'Privacy', icon: Shield },
  { id: 'account', label: 'Account', icon: User },
  { id: 'subscription', label: 'Subscription', icon: CreditCardIcon },
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'integrations', label: 'Integrations', icon: Layers },
  { id: 'advanced', label: 'Advanced', icon: Settings },
];

const TOGGLES_KEY = 'kora.settings.toggles';

type StoredToggles = Record<string, boolean | string>;

const DEFAULT_TOGGLES: StoredToggles = {
  animations: true,
  notif_email: true,
  notif_push: true,
  notif_sms: false,
  notif_weekly: true,
  notif_lowstock: true,
  notif_payments: true,
  notif_overdue: true,
  privacy_profile_visits: true,
  privacy_browse_anonymously: false,
  privacy_analytics: true,
  privacy_marketing: false,
  account_auto_save: true,
  account_shortcuts: true,
  contentLanguage: 'same',
};

function loadToggles(): StoredToggles {
  try {
    const raw = localStorage.getItem(TOGGLES_KEY);
    if (!raw) return { ...DEFAULT_TOGGLES };
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { ...DEFAULT_TOGGLES, ...(parsed as StoredToggles) };
    }
    return { ...DEFAULT_TOGGLES };
  } catch {
    return { ...DEFAULT_TOGGLES };
  }
}

export const SettingsPage = () => {
  const { t } = useTranslation();
  const { user, displayName } = useAuth();
  const {
    language, setLanguage,
    theme, setTheme,
    workspaceMode, setWorkspaceMode,
    plan,
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('general');
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);

  const [defaultBusiness, setDefaultBusiness] = useState<{ id: string; name: string; type: BusinessType } | null>(null);
  const [businessLoading, setBusinessLoading] = useState(true);
  const [businessSetupMissing, setBusinessSetupMissing] = useState(false);

  const [toggles, setToggles] = useState<StoredToggles>(loadToggles);

  useEffect(() => {
    try {
      localStorage.setItem(TOGGLES_KEY, JSON.stringify(toggles));
    } catch {
      // Storage may be unavailable (private browsing / quota); state still works in-session.
    }
  }, [toggles]);

  const setToggle = (key: string, value: boolean | string) =>
    setToggles(prev => ({ ...prev, [key]: value }));

  const contentLanguage =
    typeof toggles.contentLanguage === 'string' ? toggles.contentLanguage : 'same';

  const handleContentLanguageChange = (value: string) => {
    setToggle('contentLanguage', value);
    // A concrete content language also drives the interface language,
    // reusing the same setLanguage pattern as the other language controls.
    if (value === 'en' || value === 'fr' || value === 'rw') setLanguage(value);
  };

  const getSectionLabel = (id: string) => {
    const translated = t(`settings.${id}`);
    if (translated && translated !== `settings.${id}`) return translated;
    return settingsSections.find(s => s.id === id)?.label ?? id;
  };

  // Real account details — never invented. Falls back to honest placeholders.
  const accountName = displayName && displayName !== 'there' ? displayName : '';
  const createdDate = user?.created_at ? new Date(user.created_at) : null;
  const memberSince =
    createdDate && !Number.isNaN(createdDate.getTime())
      ? createdDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      : '';
  const planLabel = `${plan.charAt(0).toUpperCase()}${plan.slice(1)} Plan`;

  useEffect(() => {
    if (!user) {
      setBusinessLoading(false);
      return;
    }

    let active = true;
    const cachedId = localStorage.getItem('kora.activeBusinessId');
    let query = supabase.from('businesses').select('id, name, type').limit(1);
    query = cachedId ? query.eq('id', cachedId) : query.eq('owner_id', user.id);

    setBusinessLoading(true);
    setBusinessSetupMissing(false);

    query
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          const missingSchema =
            error.code === '42P01' ||
            error.code === 'PGRST205' ||
            /schema cache|does not exist|could not find the table/i.test(error.message);
          setBusinessSetupMissing(missingSchema);
          setDefaultBusiness(null);
        } else if (data) {
          localStorage.setItem('kora.activeBusinessId', data.id);
          setDefaultBusiness(data as { id: string; name: string; type: BusinessType });
        } else {
          setDefaultBusiness(null);
        }
        setBusinessLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark flex">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-navy-900 border-r border-navy-200 dark:border-navy-700 transform transition-transform duration-300 lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Settings navigation"
      >
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-navy-200 dark:border-navy-700 flex items-center justify-between">
            <a href="/" className="text-xl font-bold text-brand-600 dark:text-brand-400">Kora Business</a>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Settings sections">
            {settingsSections.map(section => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  'w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3 text-sm font-medium transition-colors',
                  activeSection === section.id
                    ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400'
                    : 'text-navy-600 dark:text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800'
                )}
              >
                <section.icon className="w-5 h-5 flex-shrink-0" />
                <span>{getSectionLabel(section.id)}</span>
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-navy-200 dark:border-navy-700">
            <p className="text-xs text-center text-navy-500 dark:text-navy-400">
              Version 1.0.0
            </p>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex-1 flex flex-col lg:pl-0 min-w-0">
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-navy-900/80 backdrop-blur-sm border-b border-navy-200 dark:border-navy-700">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-navy-500 hover:text-navy-700 dark:hover:text-navy-300 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-800"
                aria-label="Open menu"
              >
                <Menu className="w-6 h-6" />
              </button>
              <h1 className="text-lg font-semibold text-navy-900 dark:text-white hidden sm:block">
                Settings
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                  onClick={() => setShowLanguageMenu(!showLanguageMenu)}
                  className="btn-ghost text-sm flex items-center gap-1"
                  aria-label={t('common.language')}
                >
                  <Globe className="w-4 h-4" />
                  <span className="hidden sm:inline">{language.toUpperCase()}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {showLanguageMenu && (
                  <div className="absolute right-0 mt-2 w-36 bg-white dark:bg-navy-800 border border-navy-200 dark:border-navy-700 rounded-xl shadow-elevated py-1 z-50">
                    {['en', 'fr', 'rw'].map(lang => (
                      <button
                        key={lang}
                        onClick={() => { setLanguage(lang as 'en' | 'fr' | 'rw'); setShowLanguageMenu(false); }}
                        className={cn(
                          'w-full px-3 py-2 text-left text-sm transition-colors',
                          language === lang
                            ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400'
                            : 'text-navy-600 dark:text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-700'
                        )}
                      >
                        {lang === 'en' && 'English'}
                        {lang === 'fr' && 'Français'}
                        {lang === 'rw' && 'Kinyarwanda'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  onClick={() => setShowThemeMenu(!showThemeMenu)}
                  className="btn-ghost p-2"
                  aria-label={t('common.theme')}
                >
                  {theme === 'dark' ? <Moon className="w-5 h-5" /> : theme === 'light' ? <Sun className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
                </button>
                {showThemeMenu && (
                  <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-navy-800 border border-navy-200 dark:border-navy-700 rounded-xl shadow-elevated py-1 z-50">
                    {[
                      { value: 'light', label: t('common.lightMode'), icon: Sun },
                      { value: 'dark', label: t('common.darkMode'), icon: Moon },
                      { value: 'system', label: t('common.systemMode'), icon: Monitor },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => { setTheme(opt.value as 'light' | 'dark' | 'system'); setShowThemeMenu(false); }}
                        className={cn(
                          'w-full px-3 py-2 flex items-center gap-2 text-sm transition-colors',
                          theme === opt.value
                            ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400'
                            : 'text-navy-600 dark:text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-700'
                        )}
                      >
                        <opt.icon className="w-4 h-4" />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  onClick={() => setShowModeMenu(!showModeMenu)}
                  className="btn-ghost text-sm flex items-center gap-1"
                  aria-label={t('settings.mode')}
                >
                  <Layers className="w-4 h-4" />
                  <span className="hidden sm:inline capitalize">{workspaceMode}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                {showModeMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-navy-800 border border-navy-200 dark:border-navy-700 rounded-xl shadow-elevated py-1 z-50">
                    {[
                      { value: 'simple', label: t('common.simpleMode'), desc: t('settings.simpleModeDescription'), icon: Smartphone },
                      { value: 'professional', label: t('common.professionalMode'), desc: t('settings.professionalModeDescription'), icon: Monitor },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => { setWorkspaceMode(opt.value as 'simple' | 'professional'); setShowModeMenu(false); }}
                        className={cn(
                          'w-full px-3 py-2 flex items-center gap-2 text-left transition-colors',
                          workspaceMode === opt.value
                            ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400'
                            : 'text-navy-600 dark:text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-700'
                        )}
                      >
                        <opt.icon className="w-4 h-4" />
                        <div>
                          <p className="font-medium">{opt.label}</p>
                          <p className="text-xs text-navy-500 dark:text-navy-400">{opt.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <a href="/dashboard" className="btn-primary text-sm hidden sm:inline-flex">
                <LayoutDashboard className="w-4 h-4 mr-2" />
                Back to Dashboard
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
            <div>
              <h2 className="text-2xl font-bold text-navy-900 dark:text-white">
                {getSectionLabel(activeSection)}
              </h2>
              <p className="text-navy-500 dark:text-navy-400 mt-1">
                Manage your {getSectionLabel(activeSection)} preferences.
              </p>
            </div>

            {activeSection === 'general' && (
              <div className="card p-6 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Workspace Mode</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Choose how you want to interact with Kora Business.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { value: 'simple', label: t('common.simpleMode'), desc: t('settings.simpleModeDescription'), icon: Smartphone },
                      { value: 'professional', label: t('common.professionalMode'), desc: t('settings.professionalModeDescription'), icon: Monitor },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setWorkspaceMode(opt.value as 'simple' | 'professional')}
                        className={cn(
                          'p-4 rounded-xl border-2 flex items-start gap-3 transition-all',
                          workspaceMode === opt.value
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                            : 'border-navy-200 dark:border-navy-700 hover:border-brand-300 dark:hover:border-brand-600'
                        )}
                      >
                        <opt.icon className={cn('w-6 h-6 flex-shrink-0', workspaceMode === opt.value ? 'text-brand-500' : 'text-navy-400')} />
                        <div>
                          <p className="font-medium text-navy-900 dark:text-white">{opt.label}</p>
                          <p className="text-sm text-navy-500 dark:text-navy-400 mt-1">{opt.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-navy-200 dark:border-navy-700 pt-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Default Business</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">The business profile that opens by default in your workspace.</p>
                  {businessLoading ? (
                    <p className="text-sm text-navy-500 dark:text-navy-400">Loading your business…</p>
                  ) : defaultBusiness ? (
                    <div className="input max-w-md flex items-center gap-3">
                      <Building2 className="w-5 h-5 flex-shrink-0 text-brand-500" />
                      <div className="min-w-0">
                        <p className="font-medium text-navy-900 dark:text-white truncate">{defaultBusiness.name}</p>
                        <p className="text-xs text-navy-500 dark:text-navy-400">
                          {BUSINESS_TYPE_LABELS[defaultBusiness.type] ?? defaultBusiness.type}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="max-w-md rounded-xl border border-navy-200 dark:border-navy-700 p-4">
                      <p className="text-sm text-navy-600 dark:text-navy-300">
                        {businessSetupMissing
                          ? 'The business tables have not been created yet. Run supabase-schema.sql once in the Supabase SQL editor, then reload this page.'
                          : 'No business profile is linked to your account yet.'}
                      </p>
                      <a href="/onboarding" className="btn-primary text-sm mt-3">
                        Set up your business
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeSection === 'appearance' && (
              <div className="card p-6 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Theme</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Choose your preferred color scheme.</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { value: 'light', label: t('common.lightMode'), desc: t('settings.lightModeDescription'), icon: Sun },
                      { value: 'dark', label: t('common.darkMode'), desc: t('settings.darkModeDescription'), icon: Moon },
                      { value: 'system', label: t('common.systemMode'), desc: t('settings.systemModeDescription'), icon: Monitor },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setTheme(opt.value as 'light' | 'dark' | 'system')}
                        className={cn(
                          'p-4 rounded-xl border-2 flex items-start gap-3 transition-all',
                          theme === opt.value
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                            : 'border-navy-200 dark:border-navy-700 hover:border-brand-300 dark:hover:border-brand-600'
                        )}
                      >
                        <opt.icon className={cn('w-6 h-6 flex-shrink-0', theme === opt.value ? 'text-brand-500' : 'text-navy-400')} />
                        <div>
                          <p className="font-medium text-navy-900 dark:text-white">{opt.label}</p>
                          <p className="text-sm text-navy-500 dark:text-navy-400 mt-1">{opt.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-navy-200 dark:border-navy-700 pt-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Density</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Adjust the visual density of the interface.</p>
                  <p className="text-sm text-navy-400 dark:text-navy-500 mb-4">Density controls are not available yet.</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { value: 'comfortable', label: 'Comfortable', desc: 'More spacing, easier to read' },
                      { value: 'compact', label: 'Compact', desc: 'More content on screen' },
                      { value: 'condensed', label: 'Condensed', desc: 'Maximum density' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        disabled
                        title="Not available yet"
                        className={cn(
                          'p-4 rounded-xl border-2 flex items-start gap-3 transition-all',
                          'border-navy-200 dark:border-navy-700',
                          'disabled:opacity-60 disabled:cursor-not-allowed disabled:pointer-events-auto'
                        )}
                      >
                        <div className="w-6 h-6 flex-shrink-0 bg-navy-100 dark:bg-navy-800 rounded-lg" />
                        <div>
                          <p className="font-medium text-navy-900 dark:text-white">{opt.label}</p>
                          <p className="text-sm text-navy-500 dark:text-navy-400 mt-1">{opt.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-navy-200 dark:border-navy-700 pt-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Animations</h3>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={toggles.animations !== false}
                      onChange={e => setToggle('animations', e.target.checked)}
                      className="w-4 h-4 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                    />
                    <div>
                      <p className="font-medium text-navy-900 dark:text-white">Enable animations</p>
                      <p className="text-sm text-navy-500 dark:text-navy-400">Transitions, hover effects, and loading animations</p>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {activeSection === 'language' && (
              <div className="card p-6 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Interface Language</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Select your preferred language for the Kora Business interface.</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { value: 'en', label: 'English', flag: '🇺🇸', native: 'English' },
                      { value: 'fr', label: 'Français', flag: '🇫🇷', native: 'Français' },
                      { value: 'rw', label: 'Kinyarwanda', flag: '🇷🇼', native: 'Ikinyarwanda' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setLanguage(opt.value as 'en' | 'fr' | 'rw')}
                        className={cn(
                          'p-4 rounded-xl border-2 flex items-center gap-3 transition-all',
                          language === opt.value
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                            : 'border-navy-200 dark:border-navy-700 hover:border-brand-300 dark:hover:border-brand-600'
                        )}
                      >
                        <span className="text-3xl">{opt.flag}</span>
                        <div>
                          <p className="font-medium text-navy-900 dark:text-white">{opt.label}</p>
                          <p className="text-sm text-navy-500 dark:text-navy-400">{opt.native}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-navy-200 dark:border-navy-700 pt-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Content Language</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Choose how business content (products, descriptions) should be displayed.</p>
                  <label
                    htmlFor="content-language"
                    className="block text-sm font-medium text-navy-700 dark:text-navy-300 mb-2"
                  >
                    Content language
                  </label>
                  <select
                    id="content-language"
                    aria-label="Content language"
                    className="input max-w-md"
                    value={contentLanguage}
                    onChange={e => handleContentLanguageChange(e.target.value)}
                  >
                    <option value="same">Same as interface language</option>
                    <option value="en">English only</option>
                    <option value="fr">French only</option>
                    <option value="rw">Kinyarwanda only</option>
                    <option value="all">Show all available languages</option>
                  </select>
                </div>
              </div>
            )}

            {activeSection === 'notifications' && (
              <div className="card p-6 space-y-6">
                <div className="space-y-4">
                  {[
                    { id: 'email', label: 'Email Notifications', desc: 'Receive important updates via email' },
                    { id: 'push', label: 'Push Notifications', desc: 'Get real-time alerts on your device' },
                    { id: 'sms', label: 'SMS Alerts', desc: 'Critical alerts via SMS (premium feature)' },
                    { id: 'weekly', label: 'Weekly Summary', desc: 'Weekly business performance summary' },
                    { id: 'lowstock', label: 'Low Stock Alerts', desc: 'Notify when products reach low stock threshold' },
                    { id: 'payments', label: 'Payment Received', desc: 'Instant notification when payments are received' },
                    { id: 'overdue', label: 'Overdue Payments', desc: 'Reminders for outstanding customer balances' },
                  ].map(item => (
                    <label key={item.id} className="flex items-center justify-between p-4 bg-navy-50 dark:bg-navy-700/50 rounded-xl">
                      <div>
                        <p className="font-medium text-navy-900 dark:text-white">{item.label}</p>
                        <p className="text-sm text-navy-500 dark:text-navy-400">{item.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={toggles[`notif_${item.id}`] !== false}
                        onChange={e => setToggle(`notif_${item.id}`, e.target.checked)}
                        className="w-5 h-5 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'privacy' && (
              <div className="card p-6 space-y-6">
                <div className="space-y-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={toggles.privacy_profile_visits !== false}
                      onChange={e => setToggle('privacy_profile_visits', e.target.checked)}
                      className="w-5 h-5 mt-0.5 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                    />
                    <div>
                      <p className="font-medium text-navy-900 dark:text-white">Profile Visit Tracking</p>
                      <p className="text-sm text-navy-500 dark:text-navy-400">Allow tracking of who visits your business profile (required for Profile Insights)</p>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={toggles.privacy_browse_anonymously !== false}
                      onChange={e => setToggle('privacy_browse_anonymously', e.target.checked)}
                      className="w-5 h-5 mt-0.5 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                    />
                    <div>
                      <p className="font-medium text-navy-900 dark:text-white">Browse Anonymously</p>
                      <p className="text-sm text-navy-500 dark:text-navy-400">Hide your identity when visiting other business profiles</p>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={toggles.privacy_analytics !== false}
                      onChange={e => setToggle('privacy_analytics', e.target.checked)}
                      className="w-5 h-5 mt-0.5 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                    />
                    <div>
                      <p className="font-medium text-navy-900 dark:text-white">Analytics Data Collection</p>
                      <p className="text-sm text-navy-500 dark:text-navy-400">Help improve Kora Business by sharing anonymous usage data</p>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={toggles.privacy_marketing !== false}
                      onChange={e => setToggle('privacy_marketing', e.target.checked)}
                      className="w-5 h-5 mt-0.5 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                    />
                    <div>
                      <p className="font-medium text-navy-900 dark:text-white">Marketing Communications</p>
                      <p className="text-sm text-navy-500 dark:text-navy-400">Receive updates about new features, tips, and promotions</p>
                    </div>
                  </label>
                </div>

                <div className="border-t border-navy-200 dark:border-navy-700 pt-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Data Management</h3>
                  <p className="text-sm text-navy-400 dark:text-navy-500 mb-3">
                    Data export and account deletion are not available yet.
                  </p>
                  <div className="space-y-3">
                    <button
                      className="btn-outline w-full justify-start disabled:pointer-events-auto disabled:cursor-not-allowed"
                      disabled
                      title="Not available yet"
                    >
                      Download My Data
                    </button>
                    <button
                      className="btn-outline w-full justify-start border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 disabled:pointer-events-auto disabled:cursor-not-allowed"
                      disabled
                      title="Not available yet"
                    >
                      Delete My Account
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'account' && (
              <div className="card p-6 space-y-6">
                <div className="flex items-center gap-4 p-4 bg-navy-50 dark:bg-navy-700/50 rounded-xl">
                  <div className="w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400">
                    <User className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy-900 dark:text-white">
                      {accountName || 'Your account'}
                    </h3>
                    <p className="text-sm text-navy-500 dark:text-navy-400">
                      {user?.email ?? 'You are not signed in.'}
                    </p>
                    <p className="text-xs text-navy-400 dark:text-navy-500 mt-1">
                      {user ? (
                        <>
                          {planLabel}
                          {memberSince && <> • Member since {memberSince}</>}
                        </>
                      ) : (
                        <>
                          <a href="/login" className="underline hover:text-navy-600 dark:hover:text-navy-300">
                            Sign in
                          </a>{' '}
                          to see your plan and membership details.
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="border-t border-navy-200 dark:border-navy-700 pt-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Security</h3>
                  <p className="text-sm text-navy-400 dark:text-navy-500 mb-3">
                    Password changes, two-factor authentication, and security activity are not available yet.
                  </p>
                  <div className="space-y-3">
                    <button
                      className="btn-outline w-full justify-start disabled:pointer-events-auto disabled:cursor-not-allowed"
                      disabled
                      title="Not available yet"
                    >
                      <Lock className="w-4 h-4 mr-2" /> Change Password
                    </button>
                    <button
                      className="btn-outline w-full justify-start disabled:pointer-events-auto disabled:cursor-not-allowed"
                      disabled
                      title="Not available yet"
                    >
                      <Key className="w-4 h-4 mr-2" /> Two-Factor Authentication
                    </button>
                    <button
                      className="btn-outline w-full justify-start disabled:pointer-events-auto disabled:cursor-not-allowed"
                      disabled
                      title="Not available yet"
                    >
                      <Shield className="w-4 h-4 mr-2" /> Security Activity
                    </button>
                  </div>
                </div>

                <div className="border-t border-navy-200 dark:border-navy-700 pt-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Preferences</h3>
                  <div className="space-y-4">
                    <label className="flex items-center justify-between p-4 bg-navy-50 dark:bg-navy-700/50 rounded-xl">
                      <div>
                        <p className="font-medium text-navy-900 dark:text-white">Auto-save Drafts</p>
                        <p className="text-sm text-navy-500 dark:text-navy-400">Automatically save unfinished forms and drafts</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={toggles.account_auto_save !== false}
                        onChange={e => setToggle('account_auto_save', e.target.checked)}
                        className="w-5 h-5 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                      />
                    </label>
                    <label className="flex items-center justify-between p-4 bg-navy-50 dark:bg-navy-700/50 rounded-xl">
                      <div>
                        <p className="font-medium text-navy-900 dark:text-white">Keyboard Shortcuts</p>
                        <p className="text-sm text-navy-500 dark:text-navy-400">Enable keyboard shortcuts for faster navigation</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={toggles.account_shortcuts !== false}
                        onChange={e => setToggle('account_shortcuts', e.target.checked)}
                        className="w-5 h-5 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'subscription' && (
              <div className="space-y-6">
                <div className="card p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="badge badge-success text-sm mb-2">{plan.charAt(0).toUpperCase() + plan.slice(1)} Plan</span>
                      <h3 className="text-xl font-bold text-navy-900 dark:text-white">Current Subscription</h3>
                      <p className="text-navy-500 dark:text-navy-400 mt-1">Manage your Kora Business plan and billing.</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-navy-900 dark:text-white">RWF 0<span className="text-sm font-normal text-navy-500">/month</span></p>
                      <p className="text-sm text-navy-500">Billed monthly</p>
                    </div>
                  </div>
                </div>

                <div className="card p-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Available Plans</h3>
                  <div className="grid md:grid-cols-4 gap-4">
                    {[
                      { id: 'free', name: 'Free', price: 'RWF 0', period: '/month', features: ['Basic Dashboard', 'Sales & Expenses', 'Products & Stock', 'Customers', 'Basic Reports', 'Kora Find Access'], cta: 'Current Plan', popular: false },
                      { id: 'starter', name: 'Starter', price: 'RWF 1,000', period: '/6 months', features: ['Everything in Free', 'Voice Entry', 'Kora Rise Business', 'Offline Sync', 'Priority Support'], cta: 'Upgrade', popular: true },
                      { id: 'premium', name: 'Premium', price: 'RWF 3,000', period: '/4 months', features: ['Everything in Starter', 'Voice Commerce', 'Trust Score', 'QR Ordering', 'Supplier Marketplace', 'Website Studio', 'API Access'], cta: 'Upgrade', popular: false },
                      { id: 'lifetime', name: 'Lifetime', price: 'RWF 12,000', period: 'one-time', features: ['Everything in Premium', 'Lifetime Access', 'All Future Features', 'Dedicated Support', 'Custom Branding'], cta: 'Upgrade', popular: false },
                    ].map(planItem => (
                      <div key={planItem.id} className={cn(
                        'card p-6 relative flex flex-col',
                        planItem.popular && 'border-brand-500 shadow-elevated'
                      )}>
                        {planItem.popular && (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                            Most Popular
                          </div>
                        )}
                        <h4 className="font-semibold text-navy-900 dark:text-white">{planItem.name}</h4>
                        <div className="my-4">
                          <span className="text-3xl font-bold text-navy-900 dark:text-white">{planItem.price}</span>
                          <span className="text-navy-500 dark:text-navy-400">{planItem.period}</span>
                        </div>
                        <ul className="space-y-2 mb-6 flex-1">
                          {planItem.features.map((feature, i) => (
                            <li key={i} className="flex items-center gap-2 text-sm text-navy-600 dark:text-navy-400">
                              <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                        <button
                          className={cn(
                            'w-full disabled:pointer-events-auto disabled:cursor-not-allowed',
                            planItem.id === plan ? 'btn-ghost' : 'btn-primary'
                          )}
                          disabled
                          title={
                            planItem.id === plan
                              ? 'This is your current plan'
                              : 'Plan upgrades are not available yet'
                          }
                        >
                          {planItem.id === plan ? planItem.cta : 'Not available yet'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card p-6 border-rose-200 dark:border-rose-800">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-rose-800 dark:text-rose-300">Pricing Pending Approval</h4>
                      <p className="text-sm text-rose-600 dark:text-rose-400 mt-1">
                        The pricing shown above is draft and pending owner approval. 
                        Contact sales for current pricing before making decisions.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'business' && <BusinessProfileSettings />}

            {activeSection === 'team' && (
              <div className="card p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white">Team Members</h3>
                  <p className="text-sm text-navy-500 dark:text-navy-400 mt-2">
                    Team invitations are not available in this build. Only your owner account can access this workspace today.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-navy-200 dark:border-navy-700">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Member</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Role</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-200 dark:divide-navy-700">
                      <tr>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400">
                              {(displayName || user?.email || 'K').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-navy-900 dark:text-white">{displayName}</p>
                              <p className="text-sm text-navy-500 dark:text-navy-400">{user?.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="badge badge-neutral">Owner</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="badge badge-success text-xs">Active</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {['integrations', 'advanced'].includes(activeSection) && (
              <div className="card p-12 text-center">
                <div className="w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center mx-auto mb-4">
                  <Settings className="w-8 h-8 text-brand-600 dark:text-brand-400" />
                </div>
                <h3 className="text-xl font-semibold text-navy-900 dark:text-white mb-2">
                  {getSectionLabel(activeSection)}
                </h3>
                <p className="text-navy-500 dark:text-navy-400 mb-6">
                  This section is under development. Check back soon!
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default SettingsPage;