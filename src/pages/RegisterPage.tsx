import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react'
import { AuthShell } from '@/components/auth/AuthShell'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'

function passwordScore(password: string) {
  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Z]/.test(password)) score += 1
  if (/[0-9]/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password)) score += 1
  return score
}

/** Countries offered at sign-up. Rwanda comes first because Kora is built for it. */
const COUNTRIES = [
  'Rwanda',
  'Burundi',
  'Uganda',
  'Tanzania',
  'Kenya',
  'Democratic Republic of the Congo',
  'Congo-Brazzaville',
  'South Sudan',
  'Ethiopia',
  'Somalia',
  'Djibouti',
  'Sudan',
  'Zambia',
  'Malawi',
  'Mozambique',
  'Zimbabwe',
  'Botswana',
  'Namibia',
  'South Africa',
  'Lesotho',
  'Eswatini',
  'Angola',
  'Gabon',
  'Cameroon',
  'Nigeria',
  'Ghana',
  'Senegal',
  'Côte d’Ivoire',
  'Mali',
  'Burkina Faso',
  'Benin',
  'Togo',
  'Guinea',
  'Sierra Leone',
  'Liberia',
  'United States',
  'United Kingdom',
  'Canada',
  'France',
  'Belgium',
  'Germany',
  'Netherlands',
  'Spain',
  'Italy',
  'United Arab Emirates',
  'Qatar',
  'Saudi Arabia',
  'India',
  'China',
  'Japan',
  'Australia',
  'Brazil',
  'Other',
]

/** Accepts +250712345678, 0712345678, 0712 345 678 … */
function normalisePhone(value: string) {
  return value.replace(/[\s().-]/g, '')
}

function isValidPhone(value: string) {
  const cleaned = normalisePhone(value)
  return /^\+?\d{7,15}$/.test(cleaned)
}

export function RegisterPage() {
  const { signUp, session, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [country, setCountry] = useState('Rwanda')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const [resendState, setResendState] = useState<{ sending: boolean; message: string; error: boolean }>({
    sending: false,
    message: '',
    error: false,
  })

  const strength = useMemo(() => passwordScore(password), [password])

  useEffect(() => {
    if (!authLoading && session && !needsConfirmation) {
      navigate('/onboarding', { replace: true })
    }
  }, [authLoading, needsConfirmation, navigate, session])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!firstName.trim() || !lastName.trim()) {
      setError('Enter your first name and surname.')
      return
    }
    if (!isValidPhone(phone)) {
      setError('Enter a valid phone number, for example 0788 123 456 or +250 788 123 456.')
      return
    }
    if (!country) {
      setError('Choose your country.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address — we send your verification link there.')
      return
    }
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('The two passwords do not match.')
      return
    }
    if (!acceptedTerms) {
      setError('Please confirm that you accept the Kora terms and privacy policy.')
      return
    }

    setSubmitting(true)
    const result = await signUp({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      password,
      phone: normalisePhone(phone),
      country,
    })
    setSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    if (result.needsEmailConfirmation) {
      // Supabase returned no session: "Confirm email" is on, so the account
      // waits for the link in the inbox. Show the verification screen.
      setNeedsConfirmation(true)
      return
    }

    navigate('/onboarding', { replace: true })
  }

  /** Sends the verification link again (rate-limited by Supabase). */
  const handleResend = async () => {
    const target = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setResendState({ sending: false, message: 'Enter a valid email address first.', error: true })
      return
    }
    setResendState({ sending: true, message: '', error: false })
    const { error } = await supabase.auth.resend({ type: 'signup', email: target })
    setResendState({
      sending: false,
      error: Boolean(error),
      message: error
        ? `We could not resend the email: ${error.message}`
        : `Verification email sent to ${target}. Open it and click the link to continue.`,
    })
  }

  if (needsConfirmation) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle="One quick step to secure your account."
        footer={
          <Link to="/login" className="font-semibold text-navy-900 underline decoration-navy-300 underline-offset-4">
            Back to sign in
          </Link>
        }
      >
        <div className="rounded-2xl border border-navy-200 bg-white p-6 text-sm text-navy-600 shadow-sm">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Mail className="h-6 w-6" />
          </div>
          <p className="text-base font-semibold text-navy-900">Verify your email address</p>
          <p className="mt-2 leading-6">
            We sent a verification link to{' '}
            <span className="font-medium text-navy-800">{email.trim()}</span>. Open that message and click the link —
            you will land straight in your Kora workspace, already signed in.
          </p>
          <p className="mt-3 leading-6">
            Can&apos;t find it? Check your spam or promotions folder, or resend the email below.
          </p>

          {resendState.message && (
            <p
              className={`mt-4 rounded-xl px-3 py-2.5 ${
                resendState.error
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
              role="status"
            >
              {resendState.message}
            </p>
          )}

          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleResend}
              disabled={resendState.sending}
              className="btn-primary w-full justify-center"
            >
              {resendState.sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending…
                </>
              ) : (
                <>Resend verification email</>
              )}
            </button>
            <button
              type="button"
              onClick={() => setNeedsConfirmation(false)}
              className="btn-outline w-full justify-center"
            >
              Use a different email address
            </button>
          </div>

          <p className="mt-4 text-xs text-navy-400">
            The link expires after a while — if it has, request a new one and we&apos;ll send it again.
          </p>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Create your Kora account"
      subtitle="Your name, phone number, country and email — that is all we ask for."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-navy-900 underline decoration-navy-300 underline-offset-4 hover:decoration-navy-900">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-first-name" className="label">
              First name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                id="register-first-name"
                type="text"
                autoComplete="given-name"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                className="input pl-10"
                placeholder="Gasana"
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="register-last-name" className="label">
              Surname
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                id="register-last-name"
                type="text"
                autoComplete="family-name"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                className="input pl-10"
                placeholder="Eric"
                required
              />
            </div>
          </div>
        </div>
        <p className="-mt-2 text-xs text-navy-400">We will greet you with your surname, for example “Hello, Eric”.</p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-phone" className="label">
              Phone number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                id="register-phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="input pl-10"
                placeholder="0788 123 456"
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="register-country" className="label">
              Country
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <select
                id="register-country"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                className="input pl-10"
                required
              >
                {COUNTRIES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="register-email" className="label">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="input pl-10"
              placeholder="you@example.com"
              required
            />
          </div>
          <p className="mt-1.5 text-xs text-navy-400">
            We send one verification email so only you can use this address — click the link once and you are in.
            Your business email is optional and can be added later on your business profile.
          </p>
        </div>

        <div>
          <label htmlFor="register-password" className="label">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="input px-10"
              placeholder="At least 8 characters"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 transition hover:text-navy-700"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((segment) => (
              <span
                key={segment}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  segment < strength
                    ? strength <= 1
                      ? 'bg-rose-400'
                      : strength === 2
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                    : 'bg-navy-200'
                }`}
              />
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="register-confirm" className="label">
            Confirm password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              id="register-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="input pl-10"
              placeholder="Repeat your password"
              required
            />
          </div>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-navy-200 bg-white px-3 py-3 text-sm text-navy-600">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(event) => setAcceptedTerms(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-navy-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>
            I agree to Kora's terms of service and privacy policy, and I confirm that I am authorised to manage this
            business.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          {submitting ? 'Creating your account…' : 'Create account'}
          {!submitting && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </AuthShell>
  )
}

export default RegisterPage
