import { ProfileInsightsDashboard } from '@/components/profile/ProfileInsightsDashboard';

export const ProfileInsightsPage = () => {
  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark">
      <header className="border-b border-navy-200 dark:border-navy-700 bg-white/80 dark:bg-navy-900/80 backdrop-blur-sm sticky top-0 z-40">
        <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <a href="/" className="text-xl font-bold text-brand-600 dark:text-brand-400" aria-label="Kora Business Home">
                Kora Business
              </a>
            </div>
            <div className="flex items-center gap-4">
              <a href="/dashboard" className="btn-ghost text-sm">← Back to Dashboard</a>
            </div>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <ProfileInsightsDashboard />
      </main>
    </div>
  );
};

export default ProfileInsightsPage;