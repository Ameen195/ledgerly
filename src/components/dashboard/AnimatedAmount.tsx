import { useLayoutEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { formatMinor, MINOR_UNITS_PER_MAJOR } from '../../lib/money'

const DURATION_MS = 600

/**
 * The amount last shown, kept for as long as the app is open. It counts up from
 * zero once; after that it only moves when the amount has changed, so coming
 * back to the dashboard doesn't replay it.
 */
let lastShownMinor = 0

const easeOut = (t: number) => 1 - (1 - t) ** 3

/**
 * An amount that counts to its value. It writes to the DOM directly instead of
 * through state, so 600ms of animation costs no React renders. Screen readers
 * only ever get the final amount.
 */
export function AnimatedAmount({ minor, currency }: { minor: number; currency: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reducedMotion = usePrefersReducedMotion()
  const text = formatMinor(minor, currency)

  useLayoutEffect(() => {
    const element = ref.current
    const from = lastShownMinor
    if (!element || reducedMotion || from === minor) {
      lastShownMinor = minor
      return
    }

    // Whole units on the way, so decimals don't flicker; the exact amount at the end.
    const show = (progress: number) => {
      const value = Math.round((from + (minor - from) * easeOut(progress)) / MINOR_UNITS_PER_MAJOR) * MINOR_UNITS_PER_MAJOR
      element.textContent = progress >= 1 ? text : formatMinor(value, currency)
    }

    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const progress = Math.min(Math.max((now - start) / DURATION_MS, 0), 1)
      show(progress)
      if (progress < 1) frame = requestAnimationFrame(tick)
      else lastShownMinor = minor
    }
    show(0)
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      element.textContent = text
    }
  }, [minor, currency, text, reducedMotion])

  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true">
        {text}
      </span>
    </>
  )
}
