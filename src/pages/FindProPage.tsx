import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Network } from 'lucide-react';
import { BusinessDirectory } from '@/components/find/BusinessDirectory';
import { useAuth } from '@/context/AuthContext';

const GhostFibers = lazy(() => import('@/components/backgrounds/GhostFibers'));

export function FindProPage() {
  const { session } = useAuth();

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#04060d]">
      <div className="pointer-events-none fixed inset-0">
        <Suspense fallback={<div className="absolute inset-0 bg-[#04060d]" />}>
          <GhostFibers
            glowColor="#818cf8"
            secondaryColor="#38bdf8"
            gradient="along"
            speed={0.28}
            scale={1.12}
            rotation={14}
            threads={76}
            density={0.95}
            thickness={0.85}
            waves={1.15}
            twist={1.7}
            volume={0.85}
            spread={1.1}
            flow={0.28}
            depthOfField={1}
            focusDepth={-0.05}
            particles={0.55}
            sparkle={0.55}
            glow={0.95}
            brightness={1.02}
            vignette={0.42}
            grain={0.05}
            mouseInteraction
            hoverEffect="focus"
            intro
          />
        </Suspense>
      </div>
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.16),transparent_58%),linear-gradient(to_bottom,rgba(4,6,13,0.6),rgba(4,6,13,0.92))]" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="border-b border-white/5">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
            <Link to="/" className="inline-flex items-center gap-3 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-base font-black text-[#04060d]">
                K
              </span>
              <span className="text-sm font-semibold tracking-tight sm:text-base">Kora Business</span>
            </Link>
            <nav className="hidden items-center gap-1 text-sm text-white/60 md:flex">
              <Link to="/" className="rounded-lg px-3 py-2 transition hover:bg-white/5 hover:text-white">
                Home
              </Link>
              <Link to="/find" className="rounded-lg px-3 py-2 transition hover:bg-white/5 hover:text-white">
                Find
              </Link>
              <Link to="/find-pro" className="rounded-lg bg-white/10 px-3 py-2 font-medium text-white">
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
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#04060d] transition hover:bg-indigo-50"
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
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#04060d] transition hover:bg-indigo-50"
                  >
                    Join the network
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-5 py-10 sm:px-8 sm:py-14">
          <div className="mx-auto mb-6 flex w-full max-w-7xl flex-wrap items-center gap-2 text-xs text-white/45">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-400/10 px-3 py-1 text-indigo-200">
              <Network className="h-3.5 w-3.5" />
              Network mode
            </span>
            <span>Follow businesses, keep your network private, and stay close to the people you trade with.</span>
          </div>
          <BusinessDirectory pro />
        </main>

        <footer className="border-t border-white/5 px-5 py-6 text-center text-xs text-white/35 sm:px-8">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
            <span>© {new Date().getFullYear()} Kora Business · Kora Find Pro.</span>
            <div className="flex items-center gap-4">
              <Link to="/" className="inline-flex items-center gap-1.5 hover:text-white/70">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back home
              </Link>
              <Link to="/find" className="inline-flex items-center gap-1.5 hover:text-white/70">
                <Network className="h-3.5 w-3.5" />
                Kora Find directory
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default FindProPage;
