// lib/pocket-capture-context.tsx
'use client'

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react'

interface PocketCaptureContextValue {
  /** True while at least one capture form is in a dirty/active state. */
  isCaptureActive: boolean
  /**
   * Signal that a capture has started. Returns a cleanup function that
   * signals the capture has ended. Call the cleanup in a useEffect return.
   */
  beginCapture: () => () => void
}

const PocketCaptureContext = createContext<PocketCaptureContextValue>({
  isCaptureActive: false,
  beginCapture:    () => () => {},
})

export function PocketCaptureProvider({ children }: { children: ReactNode }) {
  const [activeCount, setActiveCount] = useState(0)

  const beginCapture = useCallback((): (() => void) => {
    setActiveCount(n => n + 1)
    let released = false
    return () => {
      if (released) return
      released = true
      setActiveCount(n => n - 1)
    }
  }, [])

  return (
    <PocketCaptureContext.Provider
      value={{ isCaptureActive: activeCount > 0, beginCapture }}
    >
      {children}
    </PocketCaptureContext.Provider>
  )
}

export function usePocketCapture(): PocketCaptureContextValue {
  return useContext(PocketCaptureContext)
}
