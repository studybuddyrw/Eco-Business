import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import {
  LayoutDashboard, Package, ShoppingCart, DollarSign, Users, 
  Truck, CreditCard, FileText, Settings, Globe, Plus,
  Menu, X, Bell, Moon, Sun, Monitor, Smartphone, Layers,
  ChevronDown,
  TrendingUp, Mic
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BUSINESS_TYPE_LABELS, PLAN_ENTITLEMENTS, BusinessType, Entitlements } from '@/types';
import { AccountMenu } from '@/components/dashboard/AccountMenu';
import { useBusinessName } from '@/hooks/useBusinessName';

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
  { id: 'sales', label: 'Sales', icon: ShoppingCart, href: '/dashboard/sales' },
  { id: 'products', label: 'Products', icon: Package, href: '/dashboard/products' },
  { id: 'stock', label: 'Stock', icon: Package, href: '/dashboard/stock' },
  { id: 'expenses', label: 'Expenses', icon: DollarSign, href: '/dashboard/expenses' },
  { id: 'customers', label: 'Customers', icon: Users, href: '/dashboard/customers' },
  { id: 'purchases', label: 'Purchases', icon: Truck, href: '/dashboard/purchases' },
  { id: 'payments', label: 'Payments', icon: CreditCard, href: '/dashboard/payments' },
  { id: 'reports', label: 'Reports', icon: FileText, href: '/dashboard/reports' },
  { id: 'find', label: 'Kora Find', icon: Globe, href: '/find' },
  { id: 'voice', label: 'Kora Voice', icon: Mic, href: '/voice' },
  { id: 'profile', label: 'Business Profile', icon: Settings, href: '/dashboard/profile' },
  { id: 'settings', label: 'Settings', icon: Settings, href: '/settings' },
];

// Nav hrefs that map to real routes in App.tsx; everything else is an in-page section.
const realRoutes = ['/find', '/voice', '/settings'];

const quickActions = [
  { id: 'sale', label: 'Record Sale', icon: ShoppingCart, color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' },
  { id: 'product', label: 'Add Product', icon: Plus, color: 'bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400' },
  { id: 'expense', label: 'Add Expense', icon: DollarSign, color: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400' },
  { id: 'payment', label: 'Record Payment', icon: CreditCard, color: 'bg-sky-100 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400' },
];

const businessTypeConfigs: Record<BusinessType, { dashboardWidgets: string[]; quickActions: string[] }> = {
  retail: { dashboardWidgets: ['sales', 'stock', 'customers', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  supermarket: { dashboardWidgets: ['sales', 'stock', 'purchases', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  restaurant: { dashboardWidgets: ['sales', 'stock', 'expenses', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  garage: { dashboardWidgets: ['sales', 'customers', 'expenses', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  salon: { dashboardWidgets: ['sales', 'customers', 'expenses', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  school: { dashboardWidgets: ['sales', 'customers', 'expenses', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  transport: { dashboardWidgets: ['sales', 'expenses', 'purchases', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  logistics: { dashboardWidgets: ['sales', 'expenses', 'purchases', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  tourism: { dashboardWidgets: ['sales', 'customers', 'expenses', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  realEstate: { dashboardWidgets: ['sales', 'customers', 'expenses', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  freelancer: { dashboardWidgets: ['sales', 'expenses', 'reports'], quickActions: ['sale', 'expense', 'payment'] },
  serviceProvider: { dashboardWidgets: ['sales', 'customers', 'expenses', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  sme: { dashboardWidgets: ['sales', 'stock', 'customers', 'purchases', 'reports'], quickActions: ['sale', 'product', 'payment', 'expense'] },
  other: { dashboardWidgets: ['sales', 'expenses', 'reports'], quickActions: ['sale', 'expense', 'payment'] },
};

export const DashboardPage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { businessType, setBusinessType, plan, entitlements, workspaceMode, setWorkspaceMode, theme, setTheme, language, setLanguage } = useApp();
  const businessName = useBusinessName();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);

  const config = businessType ? businessTypeConfigs[businessType] : businessTypeConfigs.retail;
  const currentPlanEntitlements = PLAN_ENTITLEMENTS[plan];

  const filteredNavigation = useMemo(() => {
    return navigation.filter(item => {
      if (item.id === 'stock' && !currentPlanEntitlements.inventory) return false;
      if (item.id === 'purchases' && !currentPlanEntitlements.purchases) return false;
      if (item.id === 'reports' && !currentPlanEntitlements.reports) return false;
      if (item.id === 'find' && !currentPlanEntitlements.koraFind) return false;
      return true;
    });
  }, [currentPlanEntitlements]);

  // Safe nav label: falls back to the item's own label when the i18n key is missing
  // (e.g. nav.voice and nav.profile don't exist in the locale files).
  const navLabel = (id: string, fallback: string) =>
    i18n.exists(`nav.${id}`) ? t(`nav.${id}`) : fallback;

  const handleNavigationClick = (id: string, href: string) => {
    setSidebarOpen(false);
    if (realRoutes.includes(href)) {
      navigate(href);
    } else {
      setActiveSection(id);
    }
  };

  if (!businessType) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark flex items-center justify-center">
        <div className="card p-8 max-w-md w-full mx-4 text-center">
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white mb-4">Welcome to Kora Business</h1>
          <p className="text-navy-600 dark:text-navy-400 mb-6">Please complete onboarding to set up your business.</p>
          <a href="/onboarding" className="btn-primary w-full">Start Onboarding</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark flex">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-navy-900 border-r border-navy-200 dark:border-navy-700 transform transition-transform duration-300 lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Main navigation"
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
          
          <div className="p-4 border-b border-navy-200 dark:border-navy-700">
            <div className="flex items-center gap-3 p-3 bg-brand-50 dark:bg-brand-900/20 rounded-xl">
              <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400">
                <Package className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-navy-900 dark:text-white truncate">{businessName || t('common.yourBusiness')}</p>
                <p className="text-xs text-navy-500 dark:text-navy-400 capitalize">{BUSINESS_TYPE_LABELS[businessType]}</p>
              </div>
              <span className="badge badge-success text-xs">{plan}</span>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Dashboard navigation">
            {filteredNavigation.map(item => (
              <button
                key={item.id}
                onClick={() => handleNavigationClick(item.id, item.href)}
                className={cn(
                  'w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3 text-sm font-medium transition-colors',
                  activeSection === item.id
                    ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400'
                    : 'text-navy-600 dark:text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800'
                )}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                <span>{navLabel(item.id, item.label)}</span>
                {currentPlanEntitlements[item.id as keyof Entitlements] === false && (
                  <span className="ml-auto badge badge-warning text-xs">{t('common.comingSoon')}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-navy-200 dark:border-navy-700">
            <div className="space-y-2">
              <Link to="/settings" className="btn-outline w-full justify-center text-sm">
                Upgrade to {plan === 'free' ? 'Starter' : plan === 'starter' ? 'Premium' : 'Lifetime'}
              </Link>
              <p className="text-xs text-center text-navy-500 dark:text-navy-400">
                Current plan: <span className="font-medium capitalize">{plan}</span>
              </p>
            </div>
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
                {navLabel(activeSection, 'Dashboard')}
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
                  aria-label={t('common.mode')}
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

              <AccountMenu />

              <button className="btn-ghost p-2 lg:hidden" aria-label="Notifications" disabled aria-disabled="true" title="Not available yet">
                <Bell className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {activeSection === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-navy-900 dark:text-white">Dashboard</h2>
                  <p className="text-navy-500 dark:text-navy-400">Welcome back! Here's your business overview.</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn-primary" disabled aria-disabled="true" title="Not available yet"><Plus className="w-4 h-4" /> Quick Action</button>
                  <button className="btn-outline" disabled aria-disabled="true" title="Not available yet"><FileText className="w-4 h-4" /> Export</button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="card p-4 xl:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-navy-700 dark:text-navy-300">Sales Overview</h3>
                    <span className="badge badge-neutral text-xs">{t('hero.sampleData')}</span>
                  </div>
                  <div className="h-48 flex items-end justify-around gap-2 px-2">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
                      <div key={day} className="flex-1 flex flex-col items-center">
                        <div className="w-full bg-brand-500 rounded-t transition-all hover:bg-brand-600" style={{ height: `${[40, 65, 45, 80, 55, 90, 35][i]}%` }} />
                        <span className="text-xs text-navy-500 dark:text-navy-400 mt-2">{day}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-navy-500 dark:text-navy-400">Money Received Today</p>
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                  </div>
                  <p className="text-2xl font-bold text-navy-900 dark:text-white">—</p>
                  <p className="text-xs text-navy-500 dark:text-navy-400 mt-1">{t('common.noData')}</p>
                </div>
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-navy-500 dark:text-navy-400">Sales Today</p>
                    <ShoppingCart className="w-4 h-4 text-brand-500" />
                  </div>
                  <p className="text-2xl font-bold text-navy-900 dark:text-white">—</p>
                  <p className="text-xs text-navy-500 dark:text-navy-400 mt-1">{t('common.noData')}</p>
                </div>
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-navy-500 dark:text-navy-400">Expenses Today</p>
                    <DollarSign className="w-4 h-4 text-rose-500" />
                  </div>
                  <p className="text-2xl font-bold text-navy-900 dark:text-white">—</p>
                  <p className="text-xs text-navy-500 dark:text-navy-400 mt-1">{t('common.noData')}</p>
                </div>
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-navy-500 dark:text-navy-400">Est. Profit Today</p>
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                  </div>
                  <p className="text-2xl font-bold text-navy-900 dark:text-white">—</p>
                  <p className="text-xs text-navy-500 dark:text-navy-400 mt-1">{t('common.noData')}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-navy-700 dark:text-navy-300">Outstanding Balances</h3>
                  </div>
                  <p className="text-sm text-navy-500 dark:text-navy-400 text-center py-10">{t('common.emptyState')}</p>
                </div>

                <div className="card p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-navy-700 dark:text-navy-300">Low Stock Alerts</h3>
                  </div>
                  <p className="text-sm text-navy-500 dark:text-navy-400 text-center py-10">{t('common.emptyState')}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="card p-4 lg:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-navy-700 dark:text-navy-300">Recent Sales</h3>
                    <button className="text-sm text-brand-600 dark:text-brand-400 hover:underline" disabled aria-disabled="true" title="Not available yet">View All</button>
                  </div>
                  <p className="text-sm text-navy-500 dark:text-navy-400 text-center py-10">{t('common.emptyState')}</p>
                </div>

                <div className="card p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium text-navy-700 dark:text-navy-300">Quick Actions</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {quickActions.map(action => (
                      <button
                        key={action.id}
                        disabled
                        aria-disabled="true"
                        title="Not available yet"
                        className={cn(
                          'p-4 rounded-xl flex flex-col items-center gap-2 text-left transition-all hover:shadow-soft',
                          action.color
                        )}
                      >
                        <action.icon className="w-6 h-6" />
                        <span className="text-sm font-medium">{action.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'products' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-navy-900 dark:text-white">Products & Services</h2>
                  <p className="text-navy-500 dark:text-navy-400">Manage your product catalog and services.</p>
                </div>
                <button className="btn-primary" disabled aria-disabled="true" title="Not available yet"><Plus className="w-4 h-4" /> Add Product</button>
              </div>
              <div className="card overflow-hidden">
                <table className="w-full">
                  <thead className="bg-navy-50 dark:bg-navy-800/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Product</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Category</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Price</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Stock</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-200 dark:divide-navy-700">
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-navy-500 dark:text-navy-400">
                        {t('common.emptyState')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeSection === 'settings' && (
            <div className="space-y-6 animate-fade-in max-w-3xl">
              <div>
                <h2 className="text-2xl font-bold text-navy-900 dark:text-white">Settings</h2>
                <p className="text-navy-500 dark:text-navy-400">Manage your workspace preferences.</p>
              </div>

              <div className="card p-6 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Workspace Mode</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Choose how you want to interact with Kora Business.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { value: 'simple', label: 'Simple Mode', desc: 'Plain language for everyday business tasks', icon: Smartphone },
                      { value: 'professional', label: 'Professional Mode', desc: 'Standard business terminology and advanced features', icon: Monitor },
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
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Theme</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Choose your preferred color scheme.</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { value: 'light', label: 'Light Mode', desc: 'Always use light theme', icon: Sun },
                      { value: 'dark', label: 'Dark Mode', desc: 'Always use dark theme', icon: Moon },
                      { value: 'system', label: 'System Mode', desc: 'Match your device setting', icon: Monitor },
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
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Language</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Select your preferred language.</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { value: 'en', label: 'English', flag: '🇺🇸' },
                      { value: 'fr', label: 'Français', flag: '🇫🇷' },
                      { value: 'rw', label: 'Kinyarwanda', flag: '🇷🇼' },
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
                        <span className="text-2xl">{opt.flag}</span>
                        <div>
                          <p className="font-medium text-navy-900 dark:text-white">{opt.label}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-navy-200 dark:border-navy-700 pt-6">
                  <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Plan & Features</h3>
                  <p className="text-navy-500 dark:text-navy-400 mb-4">Your current plan: <span className="font-medium capitalize">{plan}</span></p>
                  <div className="space-y-3">
                    {Object.entries(currentPlanEntitlements).map(([feature, enabled]) => (
                      <div key={feature} className="flex items-center justify-between p-3 bg-navy-50 dark:bg-navy-700/50 rounded-lg">
                        <span className="text-sm text-navy-700 dark:text-navy-300 capitalize">{feature.replace(/([A-Z])/g, ' $1')}</span>
                        <span className={cn('badge text-xs', enabled ? 'badge-success' : 'badge-neutral')}>
                          {enabled ? 'Enabled' : 'Locked'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {!['dashboard', 'products', 'settings'].includes(activeSection) && (
            <div className="card p-12 text-center animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center mx-auto mb-4">
                <LayoutDashboard className="w-8 h-8 text-brand-600 dark:text-brand-400" />
              </div>
              <h3 className="text-xl font-semibold text-navy-900 dark:text-white mb-2">
                {navLabel(activeSection, activeSection)}
              </h3>
              <p className="text-navy-500 dark:text-navy-400 mb-6">
                This section is under development. Check back soon!
              </p>
              <button className="btn-primary" onClick={() => setActiveSection('dashboard')}>
                Back to Dashboard
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DashboardPage;