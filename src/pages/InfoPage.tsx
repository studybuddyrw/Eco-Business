import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface InfoPageProps {
  title: string;
  children: ReactNode;
}

/**
 * Simple centered card used for the small set of static pages
 * (privacy, terms, help). Copy is intentionally honest: these pages
 * are placeholders while the full text is being prepared.
 */
export const InfoPage = ({ title, children }: InfoPageProps) => {
  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark flex flex-col">
      <header className="border-b border-navy-200 dark:border-navy-700 bg-white/80 dark:bg-navy-900/80 backdrop-blur-sm sticky top-0 z-40">
        <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between" aria-label="Main navigation">
          <Link to="/" className="text-lg font-bold text-navy-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400">
            Kora Business
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 dark:text-navy-400 hover:text-brand-600 dark:hover:text-brand-400"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to home
          </Link>
        </nav>
      </header>

      <main className="flex-1 py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="card p-6 sm:p-10">
            <span className="badge badge-warning text-xs mb-4 inline-block">Placeholder</span>
            <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white mb-4">{title}</h1>
            <div className="space-y-4 text-navy-600 dark:text-navy-400 leading-relaxed">{children}</div>

            <div className="mt-8 pt-6 border-t border-navy-200 dark:border-navy-700 text-sm text-navy-500 dark:text-navy-400">
              Looking for answers right now?{' '}
              <Link to="/faq" className="font-medium text-brand-600 dark:text-brand-400 hover:underline">
                Browse the FAQ
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-navy-950 text-navy-400 py-6 text-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          © 2024 Kora Business. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export const PrivacyPage = () => (
  <InfoPage title="Privacy Policy">
    <p>
      This page is a placeholder — the full privacy policy is being prepared and will be
      published here. Nothing written on this page is a complete or legally binding privacy
      policy, and it should not be treated as one.
    </p>
    <p>
      In short: your business data belongs to you. Accounts are isolated from each other, your
      data is not sold to third parties, and you can request deletion of your account at any
      time from Settings.
    </p>
    <p>
      Until the full policy is ready, the FAQ has a short overview of how data is handled.
    </p>
  </InfoPage>
);

export const TermsPage = () => (
  <InfoPage title="Terms of Service">
    <p>
      This page is a placeholder — the full terms of service are being prepared and will be
      published here. Nothing written on this page is a complete or legally binding agreement.
    </p>
    <p>
      Until the full terms are available, Kora Business should be understood as a preview:
      features may change, and you remain responsible for the business data you enter and for
      keeping your login credentials secure.
    </p>
    <p>
      When the complete terms are published, they will replace this notice on this page.
    </p>
  </InfoPage>
);

export const HelpPage = () => (
  <InfoPage title="Help Center">
    <p>
      This page is a placeholder — the full help center, including guides and contact options,
      is being prepared.
    </p>
    <p>
      In the meantime, the FAQ covers the most common questions about accounts, Kora Find,
      Kora Find Pro, and day-to-day business management.
    </p>
    <p>
      If your question is not answered there yet, check back shortly — real support articles
      will be added to this page as they are written.
    </p>
  </InfoPage>
);

export default InfoPage;
