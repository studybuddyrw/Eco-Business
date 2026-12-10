import { Suspense, lazy, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'

const MicroSlats = lazy(() =>
  import('@/components/backgrounds/MicroSlats').then((module) => ({ default: module.MicroSlats }))
)

interface AuthShellProps {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

const proofPoints = [
  'Sales, stock, customers and expenses in one place',
  'Built for Rwandan businesses, in three languages',
  'Secure Supabase authentication and isolated business data',
]

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#070b14] text-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden min-h-screen overflow-hidden lg:block">
        <Suspense fallback={<div className="absolute inset-0 bg-[#0b1220]" />}>
          <MicroSlats
            preset="swell"
            color="#55f75d"
            glintColor="#b7ffc0"
            backgroundColor="transparent"
            slatWidth={10}
            slatHeight={25}
            gap={3}
            roundness={0.75}
            interactive
            cursorStrength={1}
            cursorSize={40}
            swirl={0}
            trail={1.4}
            lean={0}
            intro
            className="absolute inset-0"
            style={{ width: '100%', height: '100%' }}
          />
        </Suspense>
        <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-[#05080f]/45 to-transparent" />

        <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
          <Link to="/" className="inline-flex w-fit items-center gap-3 text-white/90 transition hover:text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg font-black text-[#0b1220]">
              K
            </span>
            <span className="text-lg font-semibold tracking-tight">Kora Business</span>
          </Link>

          <div className="max-w-lg">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-emerald-300/90">
              Your entire business under one system
            </p>
            <h2 className="text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">
              Run the business you have.
              <br />
              Build the one you want.
            </h2>
            <ul className="mt-8 space-y-3">
              {proofPoints.map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm text-white/75">
                  <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-white/40">Kora Business · Rwanda</p>
        </div>
      </div>

      <div className="flex min-h-screen flex-col bg-[#f7f9f8] text-navy-900">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-navy-600 transition hover:text-navy-900">
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-950 text-sm font-black text-white">
              K
            </span>
            <span className="text-sm font-semibold">Kora Business</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-8">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <h1 className="text-3xl font-semibold tracking-tight text-navy-950">{title}</h1>
              <p className="mt-2 text-sm leading-6 text-navy-500">{subtitle}</p>
            </div>

            {children}

            {footer && <div className="mt-6 text-center text-sm text-navy-500">{footer}</div>}
          </div>
        </div>

        <div className="px-5 pb-6 text-center text-xs text-navy-400 sm:px-8">
          © {new Date().getFullYear()} Kora Business. Built for real businesses.
        </div>
      </div>
    </div>
  )
}
