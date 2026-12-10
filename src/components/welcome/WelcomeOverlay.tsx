import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import SplitText from '@/components/text/SplitText'

const HOLD_MS = 2200
const FADE_MS = 520

/**
 * Full-screen post-authentication welcome.
 *
 * Everything else is hidden behind a pure black layer. Only "Hello, <surname>"
 * is visible for roughly two seconds, then the layer fades away and the app
 * continues exactly where the user landed.
 */
export function WelcomeOverlay() {
  const { pendingWelcome, consumeWelcome } = useAuth()
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const previousOverflow = useRef<string>('')

  useEffect(() => {
    if (!pendingWelcome) return

    setVisible(true)
    setLeaving(false)

    previousOverflow.current = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const fadeTimer = window.setTimeout(() => setLeaving(true), HOLD_MS)
    const doneTimer = window.setTimeout(() => {
      setVisible(false)
      setLeaving(false)
      document.body.style.overflow = previousOverflow.current
      consumeWelcome()
    }, HOLD_MS + FADE_MS)

    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
      document.body.style.overflow = previousOverflow.current
    }
  }, [pendingWelcome, consumeWelcome])

  if (!visible || !pendingWelcome) return null

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black transition-opacity ease-out ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
      role="status"
      aria-live="polite"
      aria-label={`Hello, ${pendingWelcome}`}
    >
      <div className="w-full px-6 text-center sm:px-10">
        <SplitText
          tag="h1"
          text={`Hello, ${pendingWelcome}`}
          className="welcome-greeting text-5xl font-semibold tracking-tight text-white sm:text-7xl lg:text-8xl"
          effect="rise"
          splitType="chars"
          delay={34}
          duration={0.9}
          staggerFrom="center"
          trigger="load"
          mask
          textAlign="center"
          onLetterAnimationComplete={() => undefined}
        />
      </div>
    </div>
  )
}

export default WelcomeOverlay
