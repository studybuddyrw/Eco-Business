import { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, List, Map, Menu } from 'lucide-react';
import { BusinessDirectory } from '@/components/find/BusinessDirectory';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const GhostFibers = lazy(() => import('@/components/backgrounds/GhostFibers'));
const FindMapView = lazy(() =>
  import('@/components/find/map/FindMapView').then((module) => ({ default: module.FindMapView }))
);

export function FindPage() {
  const { session } = useAuth();
  const [view, setView] = useState<'list' | 'map'>('list');

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#04070c]">
      <div className="pointer-events-none fixed inset-0">
        <Suspense fallback={<div className="absolute inset-0 bg-[#04070c]" />}>
          <GhostFibers
            glowColor="#34d399"
            secondaryColor="#22d3ee"
            gradient="depth"
            speed={0.32}
            scale={1.05}
            rotation={22}
            threads={68}
            density={0.92}
            thickness={0.9}
            waves={0.9}
            twist={1.35}
            volume={0.75}
            spread={1}
            flow={0.32}
            depthOfField={0.9}
            focusDepth={0.1}
            particles={0.45}
            sparkle={0.4}
            glow={0.9}
            brightness={1}
            vignette={0.4}
            grain={0.05}
            mouseInteraction
            hoverEffect="focus"
            intro
          />
        </Suspense>
      </div>
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_55%),linear-gradient(to_bottom,rgba(4,7,12,0.55),rgba(4,7,12,0.9))]" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="border-b border-white/5">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
            <Link to="/" className="inline-flex items-center gap-3 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base font-black text-[#04070c]">
                K
              </span>
              <span className="text-sm font-semibold tracking-tight sm:text-base">Kora Business</span>
            </Link>
            <nav className="hidden items-center gap-1 text-sm text-white/60 md:flex">
              <Link to="/" className="rounded-lg px-3 py-2 transition hover:bg-white/5 hover:text-white">
                Home
              </Link>
              <Link to="/find" className="rounded-lg bg-white/10 px-3 py-2 font-medium text-white">
                Find
              </Link>
              <Link to="/find-pro" className="rounded-lg px-3 py-2 transition hover:bg-white/5 hover:text-white">
                Find Pro
              </Link>
              <Link to="/faq" className="rounded-lg px-3 py-2 transition hover:bg-white/5 hover:text-white">
                FAQ
              </Link>
            </nav>
            <div className="flex items-center gap-2">
              {session ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#04070c] transition hover:bg-emerald-50"
                >
                  Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="hidden rounded-xl px-3 py-2 text-sm font-medium text-white/70 transition hover:bg-white/5 hover:text-white sm:inline-flex"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#04070c] transition hover:bg-emerald-50"
                  >
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-5 py-10 sm:px-8 sm:py-14">
          <div className="mx-auto mb-6 flex w-full max-w-7xl items-center justify-between gap-4">
            <p className="text-sm text-white/50">
              {view === 'map'
                ? 'Explore real businesses across Rwanda on the map.'
                : 'Browse verified and community-listed businesses.'}
            </p>
            <div
              className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1 text-sm"
              role="group"
              aria-label="Choose view"
            >
              <button
                type="button"
                onClick={() => setView('list')}
                aria-pressed={view === 'list'}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 transition',
                  view === 'list'
                    ? 'bg-white text-[#04070c] font-semibold'
                    : 'text-white/60 hover:text-white'
                )}
              >
                <List className="h-4 w-4" />
                List
              </button>
              <button
                type="button"
                onClick={() => setView('map')}
                aria-pressed={view === 'map'}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 transition',
                  view === 'map'
                    ? 'bg-white text-[#04070c] font-semibold'
                    : 'text-white/60 hover:text-white'
                )}
              >
                <Map className="h-4 w-4" />
                Map
              </button>
            </div>
          </div>

          {view === 'map' ? (
            <Suspense
              fallback={
                <div className="flex h-[78vh] min-h-[560px] w-full items-center justify-center rounded-2xl border border-white/10 bg-[#04070c]">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent" />
                </div>
              }
            >
              <FindMapView onShowList={() => setView('list')} className="mx-auto max-w-7xl" />
            </Suspense>
          ) : (
            <BusinessDirectory />
          )}
        </main>

        <footer className="border-t border-white/5 px-5 py-6 text-center text-xs text-white/35 sm:px-8">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
            <span>© {new Date().getFullYear()} Kora Business · Real businesses, real discovery.</span>
            <div className="flex items-center gap-4">
              <Link to="/" className="inline-flex items-center gap-1.5 hover:text-white/70">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back home
              </Link>
              <Link to="/find-pro" className="inline-flex items-center gap-1.5 hover:text-white/70">
                <Menu className="h-3.5 w-3.5" />
                Kora Find Pro
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default FindPage;
