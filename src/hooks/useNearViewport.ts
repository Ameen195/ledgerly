import { useEffect, useState, type RefObject } from 'react'

/**
 * Becomes true (and stays true) once the element is within `rootMargin` of the
 * viewport. Used to mount heavy content, like charts, only when it's about to
 * be seen, instead of during page load. Without IntersectionObserver it is true
 * straight away.
 */
export function useNearViewport(ref: RefObject<Element | null>, rootMargin = '200px'): boolean {
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const element = ref.current
    if (near || !element) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, near, rootMargin])

  return near
}
