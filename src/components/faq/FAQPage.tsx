import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, ChevronDown, ChevronUp, Check, ExternalLink } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { cn } from '@/lib/utils';

interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  pendingApproval?: boolean;
}

const FAQ_CATEGORIES = [
  { id: 'all', label: 'faq.categories.all' },
  { id: 'about', label: 'faq.categories.about' },
  { id: 'accounts', label: 'faq.categories.accounts' },
  { id: 'find', label: 'faq.categories.find' },
  { id: 'findPro', label: 'faq.categories.findPro' },
  { id: 'management', label: 'faq.categories.management' },
  { id: 'subscriptions', label: 'faq.categories.subscriptions' },
  { id: 'privacy', label: 'faq.categories.privacy' },
  { id: 'offline', label: 'faq.categories.offline' },
  { id: 'support', label: 'faq.categories.support' },
];

const FAQ_ITEMS: FAQItem[] = [
  {
    id: 'what-is-kora',
    category: 'about',
    question: 'faq.questions.whatIsKora.question',
    answer: 'faq.questions.whatIsKora.answer',
  },
  {
    id: 'who-is-kora-for',
    category: 'about',
    question: 'faq.questions.whoIsKoraFor.question',
    answer: 'faq.questions.whoIsKoraFor.answer',
  },
  {
    id: 'only-for-supermarkets',
    category: 'about',
    question: 'faq.questions.onlyForSupermarkets.question',
    answer: 'faq.questions.onlyForSupermarkets.answer',
  },
  {
    id: 'what-is-kora-find',
    category: 'find',
    question: 'faq.questions.whatIsKoraFind.question',
    answer: 'faq.questions.whatIsKoraFind.answer',
  },
  {
    id: 'find-vs-find-pro',
    category: 'findPro',
    question: 'faq.questions.findVsFindPro.question',
    answer: 'faq.questions.findVsFindPro.answer',
  },
  {
    id: 'create-business-account',
    category: 'accounts',
    question: 'faq.questions.createBusinessAccount.question',
    answer: 'faq.questions.createBusinessAccount.answer',
  },
  {
    id: 'management-without-stock',
    category: 'management',
    question: 'faq.questions.managementWithoutStock.question',
    answer: 'faq.questions.managementWithoutStock.answer',
  },
  {
    id: 'simple-vs-professional',
    category: 'management',
    question: 'faq.questions.simpleVsProfessional.question',
    answer: 'faq.questions.simpleVsProfessional.answer',
  },
  {
    id: 'management-offline',
    category: 'offline',
    question: 'faq.questions.managementOffline.question',
    answer: 'faq.questions.managementOffline.answer',
  },
  {
    id: 'data-protection',
    category: 'privacy',
    question: 'faq.questions.dataProtection.question',
    answer: 'faq.questions.dataProtection.answer',
  },
  {
    id: 'subscriptions',
    category: 'subscriptions',
    question: 'faq.questions.subscriptions.question',
    answer: 'faq.questions.subscriptions.answer',
    pendingApproval: true,
  },
  {
    id: 'data-on-expiry',
    category: 'subscriptions',
    question: 'faq.questions.dataOnExpiry.question',
    answer: 'faq.questions.dataOnExpiry.answer',
  },
  {
    id: 'profile-visitors-privacy',
    category: 'privacy',
    question: 'faq.questions.profileVisitorsPrivacy.question',
    answer: 'faq.questions.profileVisitorsPrivacy.answer',
  },
  {
    id: 'contact-support',
    category: 'support',
    question: 'faq.questions.contactSupport.question',
    answer: 'faq.questions.contactSupport.answer',
  },
];

const FAQItemComponent = ({ item, isOpen, onToggle }: { item: FAQItem; isOpen: boolean; onToggle: () => void }) => {
  const { t, i18n } = useTranslation();
  const [copied, setCopied] = useState(false);

  // The locale files are updated separately; fall back to English if the key
  // has not landed yet instead of rendering the raw key.
  const pendingApprovalLabel = i18n.exists('common.pendingApproval')
    ? t('common.pendingApproval')
    : 'Pending Approval';
  const copyLabel = i18n.exists('faq.copyLink') ? t('faq.copyLink') : 'Copy link';
  const copiedLabel = i18n.exists('faq.linkCopied') ? t('faq.linkCopied') : 'Link copied!';

  const handleCopyLink = () => {
    const url = `${window.location.origin}/faq#${item.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="card overflow-hidden">
      {/* Header row: a heading containing the toggle button, with the copy
          control as a SIBLING of the toggle — never nested inside it. */}
      <div className="px-6 py-4 flex items-center justify-between gap-2">
        <h3 className="flex-1 min-w-0 text-base font-medium text-navy-900 dark:text-white">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            className="w-full flex items-center justify-between gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 rounded-lg"
          >
            <span className="flex items-center gap-2 flex-wrap">
              {item.pendingApproval && (
                <span className="badge badge-warning text-xs">{pendingApprovalLabel}</span>
              )}
              {t(item.question)}
            </span>
            {isOpen ? (
              <ChevronUp className="w-5 h-5 flex-shrink-0 text-navy-400" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-5 h-5 flex-shrink-0 text-navy-400" aria-hidden="true" />
            )}
          </button>
        </h3>
        <button
          type="button"
          onClick={handleCopyLink}
          className="p-2 shrink-0 text-navy-400 hover:text-navy-600 dark:hover:text-navy-300 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-800 transition-colors"
          aria-label={copyLabel}
          title={copied ? copiedLabel : copyLabel}
        >
          {copied ? <Check className="w-5 h-5 text-emerald-500" /> : <ExternalLink className="w-5 h-5" />}
        </button>
      </div>
      <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="px-6 pb-6 pt-0 border-t border-navy-100 dark:border-navy-700">
          <div className="prose prose-navy dark:prose-invert max-w-none mt-4">
            <p className="text-navy-600 dark:text-navy-400 leading-relaxed">{t(item.answer)}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FAQPage = () => {
  const { t, i18n } = useTranslation();
  const { language, setLanguage } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [openItems, setOpenItems] = useState<Set<string>>(new Set(['what-is-kora']));

  const toggleItem = (id: string) => {
    setOpenItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredItems = useMemo(() => {
    return FAQ_ITEMS.filter(item => {
      const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
      const matchesSearch = searchQuery === '' || 
        t(item.question).toLowerCase().includes(searchQuery.toLowerCase()) ||
        t(item.answer).toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, activeCategory, t]);

  // Only details we are willing to stand behind. The previous phone number
  // was an invented placeholder, so it is not shown as a real contact.
  const contactInfo = {
    email: 'support@korabusiness.rw',
    address: 'Kigali, Rwanda',
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark">
      <header className="border-b border-navy-200 dark:border-navy-700 bg-white/80 dark:bg-navy-900/80 backdrop-blur-sm sticky top-0 z-40">
        <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <a href="/" className="text-xl font-bold text-brand-600 dark:text-brand-400" aria-label="Kora Business Home">
                Kora Business
              </a>
              <div className="hidden md:flex items-center gap-6">
                <a href="/" className="text-sm font-medium text-navy-600 dark:text-navy-300 hover:text-brand-600 dark:hover:text-brand-400">{t('nav.home')}</a>
                <a href="/find" className="text-sm font-medium text-navy-600 dark:text-navy-300 hover:text-brand-600 dark:hover:text-brand-400">{t('nav.explore')}</a>
                <a href="/faq" className="text-sm font-medium text-navy-600 dark:text-navy-300 hover:text-brand-600 dark:hover:text-brand-400">FAQ</a>
                <a href="/voice" className="text-sm font-medium text-navy-600 dark:text-navy-300 hover:text-brand-600 dark:hover:text-brand-400">Kora Voice</a>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={language}
                onChange={e => setLanguage(e.target.value as 'en' | 'fr' | 'rw')}
                className="input py-2 px-3 text-sm bg-transparent border-0 focus:ring-0"
                aria-label={t('common.language')}
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="rw">Kinyarwanda</option>
              </select>
              <a href="/login" className="btn-ghost text-sm hidden sm:block">{t('nav.login')}</a>
              <a href="/register" className="btn-primary text-sm">{t('nav.getStarted')}</a>
            </div>
          </div>
        </nav>
      </header>

      <main>
        <section className="py-16 sm:py-24 bg-gradient-to-b from-navy-50 to-white dark:from-navy-900/50 dark:to-background-dark">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="text-4xl sm:text-5xl font-bold text-navy-900 dark:text-white mb-4">{t('faq.title')}</h1>
              <p className="text-lg text-navy-600 dark:text-navy-400 mb-8">Find answers to common questions about Kora Business.</p>
              <div className="relative max-w-md mx-auto">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-400 w-5 h-5" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={t('faq.searchPlaceholder')}
                  className="input pl-12 pr-4 py-3 text-base"
                  aria-label={t('faq.searchPlaceholder')}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="py-12" aria-labelledby="faq-categories">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row gap-8">
              <aside className="lg:w-64 flex-shrink-0" aria-label="FAQ Categories">
                <nav>
                  <h2 id="faq-categories" className="text-sm font-semibold text-navy-900 dark:text-white mb-4">
                    {i18n.exists('faq.categoriesTitle') ? t('faq.categoriesTitle') : 'Browse by category'}
                  </h2>
                  <ul className="space-y-1" role="list">
                    {FAQ_CATEGORIES.map(category => (
                      <li key={category.id}>
                        <button
                          onClick={() => setActiveCategory(category.id)}
                          className={cn(
                            'w-full px-3 py-2 rounded-xl text-left text-sm font-medium transition-all',
                            activeCategory === category.id
                              ? 'bg-brand-500 text-white shadow-soft'
                              : 'text-navy-600 dark:text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800'
                          )}
                          aria-current={activeCategory === category.id ? 'page' : undefined}
                        >
                          {t(category.label)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              </aside>

              <div className="flex-1 min-w-0">
                <div id="faq-list" className="space-y-3" role="list">
                  {filteredItems.length > 0 ? (
                    filteredItems.map(item => (
                      <FAQItemComponent
                        key={item.id}
                        item={item}
                        isOpen={openItems.has(item.id)}
                        onToggle={() => toggleItem(item.id)}
                      />
                    ))
                  ) : (
                    <div className="card p-12 text-center">
                      <Search className="w-12 h-12 text-navy-300 dark:text-navy-600 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-navy-900 dark:text-white mb-2">No questions found</h3>
                      <p className="text-navy-500 dark:text-navy-400">Try adjusting your search or category filter.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 bg-navy-50 dark:bg-navy-900/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl font-bold text-navy-900 dark:text-white mb-4">{t('faq.stillHaveQuestions')}</h2>
            <p className="text-navy-600 dark:text-navy-400 mb-8 max-w-2xl mx-auto">
              Can't find what you're looking for? Our support team is here to help.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="mailto:support@korabusiness.rw" className="btn-primary">
                {t('faq.contactUs')}
              </a>
            </div>
            <div className="mt-8 text-sm text-navy-500 dark:text-navy-400">
              <p>{contactInfo.email}</p>
              <p>{contactInfo.address}</p>
              <p className="text-xs mt-2 opacity-80">
                Support contact — add your real support details in Settings.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-navy-950 text-navy-300 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="font-semibold text-white mb-4">Products</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="/find" className="hover:text-brand-400">Kora Find</a></li>
                <li><a href="/find-pro" className="hover:text-brand-400">Kora Find Pro</a></li>
                <li><a href="/voice" className="hover:text-brand-400">Kora Voice</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-4">Account</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="/login" className="hover:text-brand-400">{t('nav.login')}</a></li>
                <li><a href="/register" className="hover:text-brand-400">{t('nav.getStarted')}</a></li>
                <li><a href="/settings" className="hover:text-brand-400">{t('nav.settings')}</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-4">Support</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="/faq" className="hover:text-brand-400">FAQ</a></li>
                <li><a href="mailto:support@korabusiness.rw" className="hover:text-brand-400">{t('faq.contactUs')}</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-navy-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-navy-500">© 2024 Kora Business. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <select
                value={language}
                onChange={e => setLanguage(e.target.value as 'en' | 'fr' | 'rw')}
                className="input py-1 px-2 text-sm bg-navy-900 border-navy-700 text-navy-100 w-auto"
                aria-label={t('common.language')}
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="rw">Kinyarwanda</option>
              </select>
            </div>
          </div>
        </div>
      </footer>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQ_ITEMS.map(item => ({
              '@type': 'Question',
              name: t(item.question),
              acceptedAnswer: {
                '@type': 'Answer',
                text: t(item.answer),
              },
            })),
          }),
        }}
      />
    </div>
  );
};

export default FAQPage;